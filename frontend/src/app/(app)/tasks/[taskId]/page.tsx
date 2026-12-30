'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { AlertCircle, RotateCcw, ArrowLeft, ShieldCheck, Cpu, CheckCircle2, Clock, Aperture } from 'lucide-react';
import { buildTaskWebSocketUrl, getTask, isAbortError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { ApiException, TaskErrorPayload, TaskStatusResponse, TaskStreamMessage } from '@/lib/types';
import { formatTaskError, formatUserFacingError } from '@/lib/error-utils';
import { WaitingBlogWindow } from '@/components/blog/WaitingBlogWindow';
import { reportClientError } from '@/lib/client-error-reporter';
import { logClientError } from '@/lib/client-log';

// Polling only runs while the task WebSocket is down. Each poll counts against the
// guest per-route limit (60/min), so stay well below it.
const POLL_INTERVAL = 2000;
// A slow poll is not evidence of failure. Only the server can expire a task.
const LONG_WAIT_POLLS = 30;
const HEARTBEAT_STALE_MS = 3 * 60 * 1000;
const INITIAL_TASK_LOOKUP_GRACE_MS = 5000;
const WAIT_NOTES = [
  { title: 'task_wait_note_queue_title', body: 'task_wait_note_queue_body' },
  { title: 'task_wait_note_audit_title', body: 'task_wait_note_audit_body' },
  { title: 'task_wait_note_ai_title', body: 'task_wait_note_ai_body' },
  { title: 'task_wait_note_done_title', body: 'task_wait_note_done_body' },
] as const;
const REVIEW_DIMENSIONS = [
  'task_wait_dimension_composition',
  'task_wait_dimension_light',
  'task_wait_dimension_color',
  'task_wait_dimension_impact',
  'task_wait_dimension_technique',
] as const;

export default function TaskPage() {
  const router = useRouter();
  const params = useParams();
  const taskId = params.taskId as string;
  const searchParams = useSearchParams();
  const urlMode = searchParams.get('mode');
  const { ensureToken, userInfo } = useAuth();
  const identity = userInfo?.user_id ?? '';
  const tokenGetterRef = useRef(ensureToken);
  tokenGetterRef.current = ensureToken;
  const taskOwnerRef = useRef(identity);
  const { t } = useI18n();
  const translationRef = useRef(t);
  translationRef.current = t;

  const STEPS = [
    { id: 'queue', label: t('task_step_queue_label'), detail: t('task_step_queue_detail'), icon: Clock, minProgress: 0, maxProgress: 19 },
    { id: 'audit', label: t('task_step_audit_label'), detail: t('task_step_audit_detail'), icon: ShieldCheck, minProgress: 20, maxProgress: 69 },
    { id: 'ai', label: t('task_step_ai_label'), detail: t('task_step_ai_detail'), icon: Cpu, minProgress: 70, maxProgress: 99 },
    { id: 'done', label: t('task_step_done_label'), detail: t('task_step_done_detail'), icon: CheckCircle2, minProgress: 100, maxProgress: 100 },
  ];

  const getActiveStep = (progress: number, status: string) => {
    if (status === 'SUCCEEDED') return STEPS.length - 1;
    return Math.max(STEPS.findIndex((step) => progress >= step.minProgress && progress <= step.maxProgress), 0);
  };

  const [task, setTask] = useState<TaskStatusResponse | null>(null);
  const [error, setError] = useState('');
  const [longWait, setLongWait] = useState(false);
  const pollCount = useRef(0);
  const pageStartedAtRef = useRef(Date.now());
  const transientErrorCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsConnectedRef = useRef(false);
  const finalRef = useRef(false);
  const errorTerminalRef = useRef(false);
  const taskRef = useRef<TaskStatusResponse | null>(null);
  const lifecycleRef = useRef(0);
  const pollRequestControllerRef = useRef<AbortController | null>(null);

  const setTransientError = (message: string) => {
    transientErrorCountRef.current += 1;
    const currentTask = taskRef.current;
    const hasActiveTask = currentTask && (currentTask.status === 'PENDING' || currentTask.status === 'RUNNING');
    if (!hasActiveTask || transientErrorCountRef.current >= 3) {
      setError(message);
    }
  };

  const handleTaskUpdate = (nextTask: TaskStatusResponse) => {
    // Ignore stale updates once a terminal state has been reached (e.g. a concurrent HTTP
    // poll returning an old RUNNING snapshot after the WebSocket already delivered SUCCEEDED).
    if (finalRef.current || nextTask.task_id !== taskId) return;

    taskRef.current = nextTask;
    transientErrorCountRef.current = 0;
    setTask(nextTask);
    setError('');
    setLongWait(
      pollCount.current >= LONG_WAIT_POLLS &&
      (nextTask.status === 'PENDING' || nextTask.status === 'RUNNING') &&
      !shouldContinueWaiting(nextTask)
    );

    if (nextTask.status === 'SUCCEEDED') {
      if (nextTask.review_id) finalRef.current = true;
      return;
    }

    if (nextTask.status === 'FAILED' || nextTask.status === 'EXPIRED' || nextTask.status === 'DEAD_LETTER') {
      finalRef.current = true;
    }
  };

  const shouldContinueWaiting = (nextTask: TaskStatusResponse) => {
    if (nextTask.status === 'PENDING' || nextTask.status === 'RUNNING') {
      if (nextTask.last_heartbeat_at) {
        const heartbeatAt = new Date(nextTask.last_heartbeat_at).getTime();
        if (!Number.isNaN(heartbeatAt) && Date.now() - heartbeatAt <= HEARTBEAT_STALE_MS) {
          return true;
        }
      }

      if (nextTask.next_attempt_at) {
        const retryAt = new Date(nextTask.next_attempt_at).getTime();
        if (!Number.isNaN(retryAt) && retryAt > Date.now()) {
          return true;
        }
      }
    }

    return false;
  };

  const poll = async (lifecycle = lifecycleRef.current) => {
    if (lifecycle !== lifecycleRef.current || finalRef.current || errorTerminalRef.current) return;
    const controller = new AbortController();
    pollRequestControllerRef.current?.abort();
    pollRequestControllerRef.current = controller;
    const isCurrent = () => !controller.signal.aborted && lifecycle === lifecycleRef.current;

    try {
      const token = await tokenGetterRef.current();
      if (!isCurrent()) return;
      const data = await getTask(taskId, token, controller.signal);
      if (!isCurrent() || finalRef.current) return;
      pollCount.current += 1;
      setError('');
      handleTaskUpdate(data);

    } catch (err) {
      if (!isCurrent() || finalRef.current || isAbortError(err)) {
        return;
      }
      reportClientError(err, { source: 'task_polling', sampleRate: 1 });
      if (err instanceof ApiException) {
        if (err.code === 'TASK_NOT_FOUND') {
          const withinGraceWindow = Date.now() - pageStartedAtRef.current < INITIAL_TASK_LOOKUP_GRACE_MS;
          const hasTaskSnapshot = taskRef.current !== null;
            if (!withinGraceWindow || hasTaskSnapshot) {
              errorTerminalRef.current = true;
              if (wsRef.current) wsRef.current.close();
              setError(formatUserFacingError(translationRef.current, err, translationRef.current('task_fetch_error')));
              return;
            }
          }
        setTransientError(formatUserFacingError(translationRef.current, err, translationRef.current('task_fetch_error')));
      } else {
        setTransientError(formatUserFacingError(translationRef.current, err, translationRef.current('task_fetch_error')));
      }
    } finally {
      if (pollRequestControllerRef.current === controller) {
        pollRequestControllerRef.current = null;
      }
      if (isCurrent() && !finalRef.current && !errorTerminalRef.current && !wsConnectedRef.current) {
        timerRef.current = setTimeout(() => void poll(lifecycle), POLL_INTERVAL);
      }
    }
  };

  // Completion navigation owns its own lifecycle. Localized copy and socket
  // reconnects must not cancel a completed task's only route to its result.
  const completedReviewId = taskOwnerRef.current === identity && task?.task_id === taskId && task.status === 'SUCCEEDED' ? task.review_id : null;
  useEffect(() => {
    if (!completedReviewId) return;
    const timer = setTimeout(() => router.push(`/reviews/${completedReviewId}`), 800);
    return () => clearTimeout(timer);
  }, [completedReviewId, router, taskId]);

  useEffect(() => {
    let cancelled = false;
    const lifecycle = ++lifecycleRef.current;
    taskOwnerRef.current = identity;
    pollCount.current = 0;
    pageStartedAtRef.current = Date.now();
    transientErrorCountRef.current = 0;
    finalRef.current = false;
    errorTerminalRef.current = false;
    wsConnectedRef.current = false;
    taskRef.current = null;
    setTask(null);
    setLongWait(false);
    setError('');

    const connect = async () => {
      try {
        const token = await tokenGetterRef.current();
        if (cancelled) return;

        const ws = new WebSocket(buildTaskWebSocketUrl(taskId), ['picspeak-auth', token]);
        wsRef.current = ws;

        ws.onopen = () => {
          if (cancelled) return;
          wsConnectedRef.current = true;
          transientErrorCountRef.current = 0;
          setError('');
          if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
          }
        };

        ws.onmessage = (event) => {
          if (cancelled || finalRef.current) return;
          const message = JSON.parse(event.data) as TaskStreamMessage | { error?: { message?: string } };
          if ('task' in message) {
            setError('');
            handleTaskUpdate(message.task);
            return;
          }
          if (message.error?.message) {
            if (message.error.message === 'Task not found') {
              const withinGraceWindow = Date.now() - pageStartedAtRef.current < INITIAL_TASK_LOOKUP_GRACE_MS;
              const hasTaskSnapshot = taskRef.current !== null;
              if (!withinGraceWindow || hasTaskSnapshot) {
                errorTerminalRef.current = true;
                setError(formatUserFacingError(translationRef.current, new ApiException(404, 'TASK_NOT_FOUND', message.error.message), translationRef.current('task_fetch_error')));
                return;
              }
            }
            setTransientError(formatUserFacingError(translationRef.current, new ApiException(500, 'TASK_STREAM_ERROR', message.error.message), translationRef.current('task_fetch_error')));
          }
        };

        ws.onerror = () => {
          if (cancelled) return;
          wsConnectedRef.current = false;
        };

        ws.onclose = () => {
          if (cancelled) return;
          const isFinal = finalRef.current;
          wsConnectedRef.current = false;
          if (!cancelled && !isFinal && !errorTerminalRef.current) {
            // Cancel any pending timer-based poll to avoid concurrent poll chains, then
            // immediately kick off a fresh poll now that the WebSocket is gone.
            if (timerRef.current) {
              clearTimeout(timerRef.current);
              timerRef.current = null;
            }
            void poll(lifecycle);
          }
        };
      } catch (err) {
        if (!cancelled) {
          logClientError('Failed to connect task websocket', err, { taskId });
          reportClientError(err, { source: 'task_polling', sampleRate: 1 });
          void poll(lifecycle);
        }
      }
    };

    void poll(lifecycle);
    void connect();

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      pollRequestControllerRef.current?.abort();
      if (wsRef.current) wsRef.current.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, identity]);

  const isNotApplicable = task?.status === 'FAILED' && task.error?.code === 'REVIEW_NOT_APPLICABLE';
  const stageInfo = task
    ? isNotApplicable
      ? { label: t('task_not_applicable_label'), detail: t('task_not_applicable_detail') }
      : task.status === 'FAILED'
      ? { label: t('task_failed_label'), detail: t('task_failed_detail') }
      : task.status === 'EXPIRED'
      ? { label: t('task_expired_label'), detail: t('task_expired_detail') }
      : task.status === 'DEAD_LETTER'
      ? { label: t('task_dead_letter_label'), detail: t('task_dead_letter_detail') }
      : null
    : null;
  const isFinal = task?.status === 'FAILED' || task?.status === 'EXPIRED' || task?.status === 'DEAD_LETTER';
  const isSuccess = task?.status === 'SUCCEEDED';
  const activeStepIdx = task ? getActiveStep(task.progress, task.status) : 0;
  const activeStep = STEPS[activeStepIdx];
  const waitNote = WAIT_NOTES[Math.min(activeStepIdx, WAIT_NOTES.length - 1)];
  const dimensionActiveIdx = Math.min(
    Math.max(Math.floor(((task?.progress ?? 0) / 100) * REVIEW_DIMENSIONS.length), 0),
    REVIEW_DIMENSIONS.length - 1
  );
  const taskError: TaskErrorPayload | null = task?.error ?? null;
  const taskErrorMessage = taskError ? formatTaskError(t, taskError, t('task_failed_detail')) : '';
  const showWaitingBlog = !isFinal && !error;
  const waitingLayoutClass = showWaitingBlog
    ? 'max-w-6xl lg:grid-cols-[minmax(0,560px)_360px]'
    : 'max-w-md';

  return (
    <div className="min-h-screen px-6 py-8 lg:flex lg:items-center lg:py-12">
      <div className={`mx-auto grid w-full items-center justify-items-center gap-6 lg:justify-items-stretch ${waitingLayoutClass}`}>
        <div className="mx-auto w-full max-w-xl text-center space-y-10 animate-fade-in">
        {/* The id only helps when reporting a problem, so it is hidden while the critique runs. */}
        {isFinal && <p className="text-xs text-ink-muted font-mono">{t('task_id_label')} {taskId}</p>}

        {isFinal ? (
          <div className="space-y-4">
            {isNotApplicable ? (
              <Aperture size={48} className="text-ink-muted mx-auto" aria-hidden="true" />
            ) : (
              <AlertCircle size={48} className="text-rust mx-auto" aria-hidden="true" />
            )}
            <div>
              <h1 className="font-display text-3xl mb-2">{stageInfo?.label}</h1>
              <p className="text-sm text-ink-muted">{stageInfo?.detail}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <div className="absolute top-5 left-[2.5rem] right-[2.5rem] h-px bg-border" />
              <div
                className="absolute top-5 left-[2.5rem] h-px bg-gold transition-all duration-700"
                style={{ width: `calc((100% - 5rem) * ${activeStepIdx / (STEPS.length - 1)})` }}
              />
              <div className="relative flex justify-between">
                {STEPS.map((step, idx) => {
                  const done = idx < activeStepIdx;
                  const active = idx === activeStepIdx;
                  const Icon = step.icon;
                  return (
                    <div key={step.id} className="flex flex-col items-center gap-2">
                      <div
                        className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-500 ${
                          done
                            ? 'bg-gold/20 border-gold text-gold'
                            : active && !isSuccess
                            ? 'bg-gold/10 border-gold/60 text-gold animate-pulse-slow'
                            : isSuccess && active
                            ? 'bg-sage/20 border-sage text-sage'
                            : 'bg-raised border-border text-ink-subtle'
                        }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </div>
                      <p
                        className={`text-xs font-mono whitespace-nowrap ${
                          done || (active && isSuccess) ? 'text-gold' : active ? 'text-ink' : 'text-ink-subtle'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="font-display text-3xl">{isSuccess ? t('task_step_done_label') : activeStep.label}</h1>
              <p className="text-sm text-ink-muted">{isSuccess ? t('task_step_done_detail') : activeStep.detail}</p>
            </div>

            {task && !isSuccess && (
              <div className="space-y-2">
                <div
                  role="progressbar"
                  aria-label={activeStep.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={task.progress}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full bg-gold rounded-full transition-all duration-700"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
                <p className="text-xs text-ink-muted font-mono">{task.progress}%</p>
              </div>
            )}
          </>
        )}

        {!isFinal && !isSuccess && (longWait || error) && (
          <div className="space-y-3">
            <p role="status" className="rounded-control border border-border bg-raised px-4 py-3 text-sm leading-6 text-ink-muted">
              {error || t('task_timeout_error')}
            </p>
            <button
              type="button"
              onClick={() => {
                if (errorTerminalRef.current) {
                  window.location.reload();
                  return;
                }
                if (pollRequestControllerRef.current) return;
                if (timerRef.current) clearTimeout(timerRef.current);
                void poll();
              }}
              className="ui-action-primary min-h-11 px-6 text-sm"
            >
              <RotateCcw size={14} aria-hidden="true" />
              {t('task_check_status')}
            </button>
            {userInfo && userInfo.plan !== 'guest' && (
              <Link href="/account/reviews" className="ui-action-secondary mx-2 min-h-11 px-4 text-sm">
                {t('review_btn_history_all')}
              </Link>
            )}
          </div>
        )}

        {!isFinal && !error && (
          <section className="rounded-card border border-border-subtle bg-surface/70 p-4 text-left shadow-level-1">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent-muted">{t('task_wait_label')}</p>
                <h2 className="mt-1 text-sm font-medium text-ink">{t(waitNote.title)}</h2>
              </div>
              <Aperture size={18} className="shrink-0 animate-spin-slow text-accent-muted" aria-hidden="true" />
            </div>
            <p className="text-xs leading-6 text-ink-muted">{t(waitNote.body)}</p>
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {REVIEW_DIMENSIONS.map((dimension, index) => (
                <div
                  key={dimension}
                  className={`rounded-md border px-2 py-2 text-center text-[10px] transition-all ${
                    index <= dimensionActiveIdx
                      ? 'border-gold/35 bg-gold/10 text-gold'
                      : 'border-border bg-raised/45 text-ink-subtle'
                  }`}
                >
                  {t(dimension)}
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-control border border-sage/20 bg-sage/5 px-3 py-2 text-xs leading-5 text-sage">
              {t('task_wait_prompt')}
            </p>
          </section>
        )}

        {urlMode === 'pro' && activeStep?.id === 'ai' && !isFinal && !isSuccess && (
          <p className="rounded-control border border-border bg-raised px-4 py-2 text-xs text-ink-muted">
            {t('task_pro_analysis_hint')}
          </p>
        )}

        {isNotApplicable && (
          <p role="status" className="rounded-control border border-border bg-raised px-4 py-2.5 text-sm text-ink-muted">
            {t('task_not_applicable_no_charge')}
          </p>
        )}
        {task?.error && !isFinal && (
          <p role="status" className="rounded-control border border-border bg-raised px-4 py-2.5 text-sm text-ink-muted">
            {t('task_retrying_notice')}
          </p>
        )}
        {task?.error && isFinal && !isNotApplicable && (
          <p role="alert" className="rounded-control border border-rust/25 bg-rust/10 px-4 py-2.5 text-sm text-rust">
            {taskErrorMessage}
          </p>
        )}
        {isFinal && !isNotApplicable && (
          <p role="status" className="rounded-control border border-border bg-raised px-4 py-2.5 text-sm text-ink-muted">
            {t('task_failed_no_charge')}
          </p>
        )}

        {completedReviewId && (
          <Link href={`/reviews/${completedReviewId}`} className="ui-action-primary min-h-11 px-6 text-sm">
            {t('practice_detail_review')}
          </Link>
        )}

        {isFinal && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => router.push('/workspace')}
              className="ui-action-primary min-h-11 px-6 text-sm"
            >
              <RotateCcw size={14} aria-hidden="true" />
              {t(isNotApplicable ? 'task_upload_photograph' : 'task_retry')}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="ui-action-secondary min-h-11 px-6 text-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {t('task_back')}
            </button>
          </div>
        )}
      </div>
      {showWaitingBlog && (
        <div className="mx-auto w-full max-w-md lg:max-w-none">
          <WaitingBlogWindow variant="review" />
        </div>
      )}
      </div>
    </div>
  );
}
