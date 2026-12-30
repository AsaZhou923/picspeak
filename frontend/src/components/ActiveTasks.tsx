'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { getGenerationTask, getTask, requestAccountApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { localeToIntlLocale } from '@/lib/locale';
import { ApiException, type ReviewMode, type TaskStatus } from '@/lib/types';

type Kind = 'review' | 'generation';
type Task = {
  task_id: string;
  created_at: string;
  mode: ReviewMode | null;
  status: TaskStatus;
  progress: number;
  resultHref?: string;
  unconfirmed?: boolean;
};

const statusKeys = {
  PENDING: 'status_pending', RUNNING: 'status_running', SUCCEEDED: 'status_succeeded',
  FAILED: 'status_failed', DEAD_LETTER: 'status_failed', EXPIRED: 'status_expired',
} as const;

// A task leaving the active list may have succeeded, failed or expired. Use its
// normal owner-checked status endpoint once, without refreshing the editor.
async function resolveTask(kind: Kind, task: Task, token: string, signal: AbortSignal): Promise<Task | null> {
  try {
    const next = kind === 'review'
      ? await getTask(task.task_id, token, signal)
      : await getGenerationTask(task.task_id, token, signal);
    const resultId = 'review_id' in next ? next.review_id : next.generation_id;
    return {
      ...task, status: next.status, progress: next.progress, unconfirmed: false,
      resultHref: next.status === 'SUCCEEDED' && resultId
        ? `/${kind === 'review' ? 'reviews' : 'generations'}/${encodeURIComponent(resultId)}`
        : undefined,
    };
  } catch (err) {
    if (err instanceof ApiException && err.status === 404) return null;
    throw err;
  }
}

export default function ActiveTasks({ kind, refreshVersion = 0 }: { kind: Kind; refreshVersion?: number }) {
  const { userInfo, token, isLoading } = useAuth();
  if (isLoading || !userInfo || !token || (kind === 'generation' && userInfo.plan === 'guest')) return null;
  return <TaskList key={`${userInfo.user_id}:${kind}`} kind={kind} token={token} refreshVersion={refreshVersion} />;
}

function TaskList({ kind, token, refreshVersion }: { kind: Kind; token: string; refreshVersion: number }) {
  const { t, locale } = useI18n();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState(false);
  const refreshRef = useRef<(() => Promise<void>) | null>(null);
  const currentToken = useRef(token);
  currentToken.current = token;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    let loading = false;
    let refreshPending = false;
    let active: Task[] = [];
    let settled: Task[] = [];

    async function refresh() {
      if (signal.aborted || document.hidden) return;
      if (loading) {
        refreshPending = true;
        return;
      }
      refreshPending = false;
      window.clearTimeout(timer);
      loading = true;
      const token = currentToken.current;
      try {
        const next = await requestAccountApi<Task[]>(`/me/active-tasks?kind=${kind}`, { token, signal });
        if (signal.aborted) return;
        const ids = new Set(next.map(item => item.task_id));
        const missing = active.filter(item => !ids.has(item.task_id));
        const outcomes = await Promise.allSettled(missing.map(item => resolveTask(kind, item, token, signal)));
        if (signal.aborted) return;
        // One unavailable status must not hide new work or block other results.
        const retry: Task[] = [];
        const ended: Task[] = [];
        outcomes.forEach((outcome, i) => {
          if (outcome.status === 'rejected') {
            const err = outcome.reason;
            if (err instanceof ApiException && (err.status === 401 || err.status === 403)) throw err;
            retry.push({ ...missing[i], unconfirmed: true });
          } else if (outcome.value) {
            const task = outcome.value;
            if (task.status === 'PENDING' || task.status === 'RUNNING') retry.push(task);
            else ended.push(task);
          }
        });
        active = [...next, ...retry];
        settled = [...ended, ...settled]
          .filter(item => !ids.has(item.task_id)).slice(0, 20);
        setTasks([...active, ...settled]);
        setError(retry.some(item => item.unconfirmed));
      } catch (err) {
        if (signal.aborted) return;
        if (err instanceof ApiException && (err.status === 401 || err.status === 403)) {
          active = [];
          settled = [];
          setTasks([]);
        }
        setError(true);
      } finally {
        loading = false;
        if (refreshPending) void refresh();
        else if (!signal.aborted && active.length) timer = window.setTimeout(refresh, 5000);
      }
    }
    refreshRef.current = refresh;
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      refreshRef.current = null;
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [kind]);

  // An uncertain submission should rediscover work without dropping existing links.
  useEffect(() => { void refreshRef.current?.(); }, [refreshVersion, kind]);

  if (!tasks.length && !error) return null;
  const review = kind === 'review';
  return (
    <section className="mb-5 space-y-2" aria-label={t('task_activity')}>
      {error && (
        <p role="status" className="text-sm text-ink-muted">
          {t('task_activity_error')}{' '}
          <button className="min-h-11 underline" type="button" onClick={() => void refreshRef.current?.()}>
            {t('task_check_status')}
          </button>
        </p>
      )}
      {tasks.map(item => {
        const active = item.status === 'PENDING' || item.status === 'RUNNING';
        const path = review ? '/tasks/' : '/generation-tasks/';
        const mode = review && item.mode ? `?mode=${item.mode}` : '';
        return (
          <Link
            key={item.task_id}
            href={item.resultHref ?? `${path}${encodeURIComponent(item.task_id)}${mode}`}
            prefetch={false}
            className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-4 py-3 text-sm text-ink hover:bg-raised"
          >
            <span>
              <span className="font-semibold">{t(review ? 'nav_critique' : 'nav_generate')}</span>{' '}
              <time className="text-xs text-ink-muted" dateTime={item.created_at}>
                {new Date(item.created_at).toLocaleTimeString(localeToIntlLocale(locale))}
              </time>
            </span>
            <span className="inline-flex items-center gap-2">
              {!item.unconfirmed && <span>{t(statusKeys[item.status])}{active && ` ${item.progress}%`}</span>}
              <span className="font-medium text-accent">{t(active ? 'task_resume' : 'task_view')}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </section>
  );
}
