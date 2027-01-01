'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ChevronRight, RefreshCw, Repeat2, SlidersHorizontal } from 'lucide-react';
import {
  deleteReview,
  getPracticeLegacyComparisons,
  getPracticeSession,
  getPracticeSessions,
  getPracticeSummary,
  isAbortError,
  updatePracticeSession,
} from '@/lib/api';
import { evictPhotoPreviewCache } from '@/lib/photo-preview-cache';
import { evictReviewThumbnailCache } from '@/lib/review-thumbnail-cache';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import ActiveTasks from '@/components/ActiveTasks';
import { useAuth } from '@/lib/auth-context';
import {
  ImageType,
  PracticeKind,
  PracticeLifecycle,
  PracticeSessionListItem,
  PracticeSessionResponse,
  PracticeSessionsQuery,
  PracticeSummaryResponse,
  RetakeDimensionKey,
  ReviewHistoryItem,
} from '@/lib/types';
import { useI18n } from '@/lib/i18n';
import { formatUserFacingError } from '@/lib/error-utils';
import { buildHistoryGrowthSnapshot } from '@/lib/review-growth';
import ProPromoCard from '@/components/marketing/ProPromoCard';
import { getProUpgradeTriggerCopy } from '@/lib/pro-conversion';
import {
  displayDateToIso,
  isInvalidCompletedDate,
} from '@/lib/date-filters';
import {
  getHistoryCopy,
  getHistoryGrowthCopy,
  getHistoryPracticeThemeCopy,
  getImageTypeLabel,
} from '@/lib/review-history-copy';
import {
  DateFilterField,
  ReviewCard,
  ReviewGrowthPanel,
  ReviewHistorySkeletonList,
} from '@/features/reviews/components/ReviewHistoryPanels';
import { GalleryConfirmDialog } from '@/features/reviews/components/GalleryConfirmDialog';
import { RetakeProgressPanel } from '@/features/reviews/components/RetakeProgressPanel';
import { getGalleryActionCopy } from '@/lib/review-page-copy';
import { getRetakeCoachCopy } from '@/lib/retake-coach-copy';
import {
  isFreshPracticeRequest,
  type PracticeJournalCopy,
} from '@/features/practice/journal';
import {
  LegacyRetakeList,
  PracticeJournalEmpty,
  PracticeJournalLoading,
  PracticeSessionCard,
  PracticeSessionDetail,
  PracticeSummaryPanel,
} from '@/features/practice/components/PracticeJournalPanels';
import { ReviewOrganizationPanel } from '@/features/reviews/components/ReviewOrganizationPanel';
import { ReviewVisibilityPanel } from '@/features/reviews/components/ReviewVisibilityPanel';
import {
  createOrganizedReviewShare,
  disableReviewPublicVisibility,
  getOrganizedMyReviews,
  getReviewVisibility,
  revokeReviewShare,
  updateOrganizedReviewMeta,
  type OrganizedReviewHistoryQuery,
  type ReviewVisibilityResponse,
} from '@/features/reviews/api/reviewOrganizationApi';

type FilterDraft = {
  createdFrom: string;
  createdTo: string;
  minScore: string;
  maxScore: string;
  imageType: '' | ImageType;
  q: string;
  tag: string;
};

type HistoryView = 'reviews' | 'practice';

type OrganizationPayload = { tags: string[]; note: string };

type VisibilityAction = 'refresh' | 'createShare' | 'revokeShare' | 'addGallery' | 'removeGallery' | 'stopAll';

/** Keeps the cause rather than its text, so the message follows the current language. */
type VisibilityFailure = { action: VisibilityAction; cause: unknown; submitted?: boolean };

/** Progress and failures belong to one critique, never to whichever one is selected now. */
type ReviewActivity = {
  organizationBusy?: boolean;
  organizationStatus?: string;
  organizationError?: { cause: unknown } | null;
  /** Submitted tags and note without a confirmed save. Held in memory for this session only. */
  unsaved?: OrganizationPayload | null;
  visibility?: ReviewVisibilityResponse | null;
  visibilityBusy?: boolean;
  visibilityStatus?: string;
  visibilityError?: VisibilityFailure | null;
};

const IDLE_ACTIVITY: ReviewActivity = {};

function visibilityReached(action: VisibilityAction, visibility: ReviewVisibilityResponse): boolean {
  switch (action) {
    case 'createShare': return visibility.share_enabled;
    case 'revokeShare': return !visibility.share_enabled;
    case 'addGallery': return visibility.gallery_visible;
    case 'removeGallery': return !visibility.gallery_visible;
    case 'stopAll': return !visibility.share_enabled && !visibility.gallery_visible;
    default: return true;
  }
}

type PracticeFilters = {
  lifecycle: PracticeLifecycle | 'all';
  dimension: RetakeDimensionKey | 'all';
  practiceKind: PracticeKind | 'all';
};

const EMPTY_FILTERS: FilterDraft = {
  createdFrom: '',
  createdTo: '',
  minScore: '',
  maxScore: '',
  imageType: '',
  q: '',
  tag: '',
};

const EMPTY_PRACTICE_FILTERS: PracticeFilters = {
  lifecycle: 'all',
  dimension: 'all',
  practiceKind: 'all',
};

const PRACTICE_DIMENSIONS: RetakeDimensionKey[] = ['composition', 'lighting', 'color', 'impact', 'technical'];
const PRACTICE_KINDS: PracticeKind[] = ['capture_retake', 'edit_revision', 'same_image_recheck'];
const IMAGE_TYPES: ImageType[] = ['default', 'landscape', 'portrait', 'street', 'still_life', 'architecture'];

function toQuery(filters: FilterDraft): OrganizedReviewHistoryQuery {
  const query: OrganizedReviewHistoryQuery = { limit: 20 };

  const createdFromIso = displayDateToIso(filters.createdFrom);
  const createdToIso = displayDateToIso(filters.createdTo);

  if (createdFromIso) {
    query.created_from = new Date(`${createdFromIso}T00:00:00`).toISOString();
  }
  if (createdToIso) {
    query.created_to = new Date(`${createdToIso}T23:59:59.999`).toISOString();
  }
  if (filters.minScore !== '') {
    query.min_score = Number(filters.minScore);
  }
  if (filters.maxScore !== '') {
    query.max_score = Number(filters.maxScore);
  }
  if (filters.imageType) {
    query.image_type = filters.imageType;
  }
  const q = filters.q.replace(/\s+/g, ' ').trim();
  if (q) {
    query.q = q;
  }
  const tags = filters.tag
    .split(/[,\n#]/)
    .map((tag) => tag.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (tags.length > 0) {
    query.tag = tags;
  }

  return query;
}

function toPracticeQuery(filters: PracticeFilters): PracticeSessionsQuery {
  return {
    limit: 20,
    lifecycle: filters.lifecycle,
    dimension: filters.dimension,
    practice_kind: filters.practiceKind,
  };
}

function formatPracticeGenre(locale: string, genre: string | null): string | null {
  if (!genre) return null;
  if (IMAGE_TYPES.includes(genre as ImageType)) {
    return getImageTypeLabel(locale, genre as ImageType);
  }
  return genre;
}

export default function ReviewHistoryPage() {
  const { userInfo, isLoading } = useAuth();
  const identity = `${isLoading ? 'loading' : 'ready'}:${userInfo?.user_id ?? 'signed-out'}`;
  return <ReviewHistorySession key={identity} />;
}

function ReviewHistorySession() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { ensureToken, userInfo } = useAuth();
  const { t, locale } = useI18n();
  const copy = useMemo(() => getHistoryCopy(locale), [locale]);
  const retakeCopy = useMemo(() => getRetakeCoachCopy(locale), [locale]);
  const growthCopy = useMemo(() => getHistoryGrowthCopy(locale), [locale]);
  const galleryActionCopy = useMemo(() => getGalleryActionCopy(locale), [locale]);
  const plan = userInfo?.plan ?? 'guest';
  const historyPromoCopy = useMemo(() => getProUpgradeTriggerCopy(locale, 'history_trend'), [locale]);
  const reviewSectionCopy = useMemo(() => {
    if (locale === 'zh') {
      return {
        organize: '分享、标签与备注',
        retake: '重拍记录与进度',
        growth: '成长摘要',
        pro: 'Pro 历史',
      };
    }
    if (locale === 'ja') {
      return {
        organize: '共有・タグ・メモ',
        retake: '再撮影の記録と進捗',
        growth: '成長サマリー',
        pro: 'Pro 履歴',
      };
    }
    return {
      organize: 'Sharing, tags and notes',
      retake: 'Retake records and progress',
      growth: 'Growth summary',
      pro: 'Pro history',
    };
  }, [locale]);

  const initialView = searchParams.get('view') === 'practice' ? 'practice' : 'reviews';
  const focusedSessionId = searchParams.get('session_id');
  const [view, setView] = useState<HistoryView>(initialView);
  const [items, setItems] = useState<ReviewHistoryItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<{ cause: unknown } | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<{ cause: unknown } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [draftFilters, setDraftFilters] = useState<FilterDraft>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterDraft>(EMPTY_FILTERS);

  const [practiceItems, setPracticeItems] = useState<PracticeSessionListItem[]>([]);
  const [practiceCursor, setPracticeCursor] = useState<string | null>(null);
  const [practiceHasMore, setPracticeHasMore] = useState(false);
  const [practiceLoading, setPracticeLoading] = useState(true);
  const [practiceLoadingMore, setPracticeLoadingMore] = useState(false);
  const [practiceError, setPracticeError] = useState('');
  const [practiceMoreError, setPracticeMoreError] = useState('');
  const [lifecycleError, setLifecycleError] = useState<{ sessionId: string; lifecycle: PracticeLifecycle; message: string } | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [practiceFilters, setPracticeFilters] = useState<PracticeFilters>(EMPTY_PRACTICE_FILTERS);
  const [practiceSummary, setPracticeSummary] = useState<PracticeSummaryResponse | null>(null);
  const [legacyRetakes, setLegacyRetakes] = useState<ReviewHistoryItem[]>([]);
  const [legacyCursor, setLegacyCursor] = useState<string | null>(null);
  const [legacyHasMore, setLegacyHasMore] = useState(false);
  const [legacyLoading, setLegacyLoading] = useState(false);
  const [legacyLoadingMore, setLegacyLoadingMore] = useState(false);
  const [legacyError, setLegacyError] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<PracticeSessionResponse | null>(null);
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [selectedError, setSelectedError] = useState('');
  const [lifecycleBusyId, setLifecycleBusyId] = useState<string | null>(null);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [activity, setActivity] = useState<Record<string, ReviewActivity>>({});
  const [galleryConfirmReviewId, setGalleryConfirmReviewId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewHistoryItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteFeedback, setDeleteFeedback] = useState('');
  const practiceListRequestRef = useRef(0);
  const practiceListAbortRef = useRef<AbortController | null>(null);
  const practiceSummaryRequestRef = useRef(0);
  const practiceSummaryAbortRef = useRef<AbortController | null>(null);
  const practiceDetailRequestRef = useRef(0);
  const legacyRequestRef = useRef(0);
  const legacyAbortRef = useRef<AbortController | null>(null);
  const reviewListAbortRef = useRef<AbortController | null>(null);
  const reviewPageBusyRef = useRef(false);
  const reviewListLoadingRef = useRef(false);
  // Aborted when the page or its owner goes away; list reloads leave it alone so
  // a write that already left the browser can still report its result.
  const sessionAbortRef = useRef<AbortController | null>(null);
  const writeLocksRef = useRef(new Map<string, 'save' | 'visibility'>());
  const visibilitySequenceRef = useRef(new Map<string, number>());
  // Critiques whose last visibility change may or may not have reached the server.
  const uncertainVisibilityRef = useRef(new Set<string>());
  const withdrawnSavesRef = useRef(new Set<string>());
  const practiceLoadingRef = useRef(false);
  const draftDirtyRef = useRef(false);
  const ensureTokenRef = useRef(ensureToken);
  ensureTokenRef.current = ensureToken;

  const createdFromInvalid = isInvalidCompletedDate(draftFilters.createdFrom);
  const createdToInvalid = isInvalidCompletedDate(draftFilters.createdTo);
  const hasInvalidDate = createdFromInvalid || createdToInvalid;
  const dimensionLabels = useMemo(
    () => ({
      composition: t('score_composition'),
      lighting: t('score_lighting'),
      color: t('score_color'),
      impact: t('score_impact'),
      technical: t('score_technical'),
    }),
    [t]
  );
  const growthWindowItems = useMemo(() => {
    const sortedItems = [...items].sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
    return plan === 'pro' ? sortedItems : sortedItems.slice(0, 6);
  }, [items, plan]);
  const growthSnapshot = useMemo(() => buildHistoryGrowthSnapshot(growthWindowItems), [growthWindowItems]);
  const selectedReview = useMemo(
    () => items.find((item) => item.review_id === selectedReviewId) ?? items[0] ?? null,
    [items, selectedReviewId],
  );
  const selectedSessionIsListed = useMemo(
    () => Boolean(selectedSessionId && practiceItems.some((item) => item.session_id === selectedSessionId)),
    [practiceItems, selectedSessionId],
  );
  const practiceThemeCopy = useMemo(
    () => getHistoryPracticeThemeCopy(
      locale,
      dimensionLabels[growthSnapshot.practiceTheme.dimension],
      growthSnapshot.practiceTheme.intensity,
      plan === 'pro',
      growthSnapshot.practiceTheme.reviewCount,
      items.length,
    ),
    [dimensionLabels, growthSnapshot.practiceTheme, items.length, locale, plan]
  );

  const practiceLabels = useMemo<PracticeJournalCopy>(() => ({
    assessment: {
      achieved: t('practice_assessment_achieved'),
      partial: t('practice_assessment_partial'),
      not_achieved: t('practice_assessment_not_achieved'),
      indeterminate: t('practice_assessment_indeterminate'),
      unknown: t('practice_assessment_unknown'),
      failed: t('practice_assessment_failed'),
    },
    attemptState: {
      not_started: t('practice_attempt_not_started'),
      pending: t('practice_attempt_pending'),
      not_applicable: t('practice_attempt_not_applicable'),
      failed: t('practice_attempt_failed'),
      success: t('practice_attempt_success'),
    },
    lifecycle: {
      active: t('practice_lifecycle_active'),
      completed: t('practice_lifecycle_completed'),
      archived: t('practice_lifecycle_archived'),
    },
    kind: {
      capture_retake: t('practice_kind_capture_retake'),
      edit_revision: t('practice_kind_edit_revision'),
      same_image_recheck: t('practice_kind_same_image_recheck'),
    },
    sourceAccess: {
      available: t('practice_source_available'),
      hidden: t('practice_source_hidden'),
      deleted: t('practice_source_deleted'),
      expired: t('practice_source_expired'),
      photo_unavailable: t('practice_source_photo_unavailable'),
    },
  }), [t]);

  const activeReviewId = selectedReview?.review_id ?? null;
  const currentViewRef = useRef({ view, activeReviewId });
  currentViewRef.current = { view, activeReviewId };
  const selectedActivity = (activeReviewId && activity[activeReviewId]) || IDLE_ACTIVITY;
  const selectedBusy = Boolean(selectedActivity.organizationBusy || selectedActivity.visibilityBusy);
  const describeFailure = (lead: string, cause: unknown) => `${lead} ${formatUserFacingError(t, cause, copy.tryAgain)}`;
  const visibilityFailure = selectedActivity.visibilityError;
  const visibilityFailureLeads: Record<VisibilityAction, string> = {
    refresh: copy.refreshFailed,
    createShare: copy.createShareFailed,
    revokeShare: copy.revokeShareFailed,
    addGallery: copy.addGalleryFailed,
    removeGallery: copy.removeGalleryFailed,
    stopAll: copy.stopAllFailed,
  };

  const patchActivity = useCallback((reviewId: string, patch: ReviewActivity) => {
    setActivity((prev) => ({ ...prev, [reviewId]: { ...prev[reviewId], ...patch } }));
  }, []);

  const patchReview = useCallback((reviewId: string, patch: Partial<ReviewHistoryItem>) => {
    setItems((prev) => prev.map((item) => (item.review_id === reviewId ? { ...item, ...patch } : item)));
  }, []);

  const applyVisibility = useCallback((reviewId: string, visibility: ReviewVisibilityResponse) => {
    patchActivity(reviewId, { visibility });
    patchReview(reviewId, {
      gallery_visible: visibility.gallery_visible,
      gallery_audit_status: visibility.gallery_audit_status,
      gallery_added_at: visibility.gallery_added_at,
      is_shared: visibility.share_enabled,
    });
  }, [patchActivity, patchReview]);

  useEffect(() => {
    const controller = new AbortController();
    const locks = writeLocksRef.current;
    sessionAbortRef.current = controller;
    return () => {
      controller.abort();
      locks.clear();
    };
  }, []);

  const fetchPage = useCallback(
    async (nextCursor: string | undefined, activeFilters: FilterDraft, signal: AbortSignal) => {
      const setFailure = nextCursor ? setLoadMoreError : setListError;
      setFailure(null);
      try {
        const token = await ensureTokenRef.current();
        if (signal.aborted) return;
        const data = await getOrganizedMyReviews(token, {
          ...toQuery(activeFilters),
          cursor: nextCursor,
        }, signal);

        if (signal.aborted) return;
        if (nextCursor) {
          setItems((prev) => [...prev, ...data.items]);
        } else {
          setItems(data.items);
        }

        setCursor(data.next_cursor);
        setHasMore(data.next_cursor !== null);
      } catch (err) {
        if (isAbortError(err) || signal.aborted) return;
        setFailure({ cause: err });
      }
    },
    []
  );

  const fetchPracticeSummary = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = ++practiceSummaryRequestRef.current;
      try {
        setSummaryLoading(true);
        setSummaryError('');
        const token = await ensureToken();
        const summaryData = await getPracticeSummary(token, signal);
        if (!isFreshPracticeRequest(requestId, practiceSummaryRequestRef.current, signal)) return;
        setPracticeSummary(summaryData);
      } catch (err) {
        if (isAbortError(err) || !isFreshPracticeRequest(requestId, practiceSummaryRequestRef.current, signal)) return;
        setPracticeSummary(null);
        setSummaryError(formatUserFacingError(t, err, t('practice_summary_err_fetch')));
      } finally {
        if (isFreshPracticeRequest(requestId, practiceSummaryRequestRef.current, signal)) setSummaryLoading(false);
      }
    },
    [ensureToken, t]
  );

  const fetchPracticePage = useCallback(
    async (options: { cursor?: string; signal?: AbortSignal; reset?: boolean } = {}) => {
      const { cursor: nextCursor, signal, reset = !options.cursor } = options;
      const requestId = ++practiceListRequestRef.current;
      try {
        const token = await ensureToken();
        const sessionData = await getPracticeSessions(token, {
          ...toPracticeQuery(practiceFilters),
          cursor: nextCursor,
        }, signal);
        if (!isFreshPracticeRequest(requestId, practiceListRequestRef.current, signal)) return;

        if (nextCursor) {
          setPracticeItems((prev) => [...prev, ...sessionData.items]);
        } else {
          setPracticeItems(sessionData.items);
          if (reset) setSelectedSessionId(focusedSessionId ?? sessionData.items[0]?.session_id ?? null);
        }
        setPracticeCursor(sessionData.next_cursor);
        setPracticeHasMore(sessionData.next_cursor !== null);
        setPracticeError('');
        setPracticeMoreError('');
      } catch (err) {
        if (isAbortError(err) || !isFreshPracticeRequest(requestId, practiceListRequestRef.current, signal)) return;
        const message = formatUserFacingError(t, err, t('practice_err_fetch'));
        if (nextCursor) setPracticeMoreError(message);
        else setPracticeError(message);
      }
    },
    [ensureToken, focusedSessionId, practiceFilters, t]
  );

  const fetchLegacyComparisons = useCallback(
    async (options: { cursor?: string; signal?: AbortSignal } = {}) => {
      const { cursor: nextCursor, signal } = options;
      const requestId = ++legacyRequestRef.current;
      try {
        const token = await ensureToken();
        const data = await getPracticeLegacyComparisons(token, { cursor: nextCursor, limit: 20 }, signal);
        if (!isFreshPracticeRequest(requestId, legacyRequestRef.current, signal)) return;
        if (nextCursor) {
          setLegacyRetakes((prev) => [...prev, ...data.items]);
        } else {
          setLegacyRetakes(data.items);
        }
        setLegacyCursor(data.next_cursor);
        setLegacyHasMore(data.next_cursor !== null);
        setLegacyError('');
      } catch (err) {
        if (isAbortError(err) || !isFreshPracticeRequest(requestId, legacyRequestRef.current, signal)) return;
        setLegacyError(formatUserFacingError(t, err, t('practice_legacy_err_fetch')));
      }
    },
    [ensureToken, t]
  );

  useEffect(() => {
    if (view !== 'reviews') return;
    reviewListAbortRef.current?.abort();
    const controller = new AbortController();
    reviewListAbortRef.current = controller;
    reviewPageBusyRef.current = false;
    reviewListLoadingRef.current = true;
    setLoadingMore(false);
    setLoadMoreError(null);
    setGalleryConfirmReviewId(null);
    setDeleteTarget(null);
    setDeleteBusy(false);
    setDeleteError('');
    setDeleteFeedback('');
    setItems([]);
    setCursor(null);
    setHasMore(false);
    setLoading(true);
    fetchPage(undefined, appliedFilters, controller.signal).finally(() => {
      if (controller.signal.aborted) return;
      reviewListLoadingRef.current = false;
      setLoading(false);
    });
    return () => {
      controller.abort();
      reviewListLoadingRef.current = false;
    };
    // A renewed token or a language change keeps the same records, so neither may
    // clear the list and the draft with it. A new owner remounts this component.
  }, [fetchPage, appliedFilters, reloadKey, view]);

  useEffect(() => {
    const nextView = searchParams.get('view') === 'practice' ? 'practice' : 'reviews';
    setView(nextView);
  }, [searchParams]);

  useEffect(() => {
    if (view === 'practice' && focusedSessionId) {
      setSelectedSessionId(focusedSessionId);
    }
  }, [focusedSessionId, view]);

  useEffect(() => {
    if (view !== 'reviews' || items.length === 0) return;
    if (!selectedReviewId || !items.some((item) => item.review_id === selectedReviewId)) {
      setSelectedReviewId(items[0].review_id);
    }
  }, [items, selectedReviewId, view]);

  const loadVisibility = useCallback(async (reviewId: string, options: { signal?: AbortSignal; manual?: boolean } = {}): Promise<ReviewVisibilityResponse | undefined> => {
    const session = sessionAbortRef.current?.signal;
    // A write in progress publishes the visibility it produced when it finishes.
    if (!session || session.aborted || writeLocksRef.current.has(reviewId)) return;
    const sequence = (visibilitySequenceRef.current.get(reviewId) ?? 0) + 1;
    visibilitySequenceRef.current.set(reviewId, sequence);
    const isCurrent = () => !session.aborted && visibilitySequenceRef.current.get(reviewId) === sequence;
    setActivity((prev) => {
      const entry = prev[reviewId];
      // Until a read succeeds, the last failed change stays on screen.
      const keepError = entry?.visibilityError && entry.visibilityError.action !== 'refresh';
      return {
        ...prev,
        [reviewId]: { ...entry, visibilityBusy: true, visibilityError: keepError ? entry.visibilityError : null },
      };
    });
    try {
      const token = await ensureTokenRef.current();
      if (!isCurrent() || options.signal?.aborted) return;
      const visibility = await getReviewVisibility(reviewId, token, options.signal);
      if (!isCurrent() || options.signal?.aborted) return;
      applyVisibility(reviewId, visibility);
      setActivity((prev) => {
        const failure = prev[reviewId]?.visibilityError;
        if (!failure || (!options.manual && !visibilityReached(failure.action, visibility))) return prev;
        return { ...prev, [reviewId]: { ...prev[reviewId], visibilityError: null } };
      });
      return visibility;
    } catch (err) {
      if (!isCurrent() || options.signal?.aborted || isAbortError(err)) return;
      setActivity((prev) => ({
        ...prev,
        [reviewId]: { ...prev[reviewId], visibilityError: prev[reviewId]?.visibilityError ?? { action: 'refresh', cause: err } },
      }));
    } finally {
      if (isCurrent()) patchActivity(reviewId, { visibilityBusy: false });
    }
  }, [applyVisibility, patchActivity]);

  useEffect(() => {
    if (view !== 'reviews' || !activeReviewId) return;
    const controller = new AbortController();
    void loadVisibility(activeReviewId, { signal: controller.signal });
    return () => controller.abort();
  }, [activeReviewId, loadVisibility, view]);

  const practiceFetchersRef = useRef({ list: fetchPracticePage, summary: fetchPracticeSummary });
  practiceFetchersRef.current = { list: fetchPracticePage, summary: fetchPracticeSummary };

  /** Replaces any list request with one for the current filters and settles the loading state it took over. */
  const startPracticeList = useCallback((reset: boolean) => {
    practiceListAbortRef.current?.abort();
    const controller = new AbortController();
    practiceListAbortRef.current = controller;
    setPracticeLoadingMore(false);
    if (reset) {
      practiceLoadingRef.current = true;
      setPracticeLoading(true);
    }
    void practiceFetchersRef.current.list({ signal: controller.signal, reset }).finally(() => {
      if (controller.signal.aborted) return;
      practiceLoadingRef.current = false;
      setPracticeLoading(false);
    });
  }, []);

  const startPracticeSummary = useCallback(() => {
    practiceSummaryAbortRef.current?.abort();
    const controller = new AbortController();
    practiceSummaryAbortRef.current = controller;
    void practiceFetchersRef.current.summary(controller.signal);
  }, []);

  useEffect(() => {
    if (view !== 'practice') return;
    setPracticeItems([]);
    setPracticeCursor(null);
    setPracticeHasMore(false);
    setPracticeError('');
    setPracticeMoreError('');
    setLifecycleError(null);
    startPracticeList(true);
    startPracticeSummary();
    return () => {
      // A lifecycle change may have replaced the requests started here.
      practiceListAbortRef.current?.abort();
      practiceSummaryAbortRef.current?.abort();
    };
  }, [fetchPracticePage, fetchPracticeSummary, startPracticeList, startPracticeSummary, userInfo?.access_token, view]);

  useEffect(() => {
    if (view !== 'practice') return;
    legacyAbortRef.current?.abort();
    const controller = new AbortController();
    legacyAbortRef.current = controller;
    setLegacyRetakes([]);
    setLegacyCursor(null);
    setLegacyHasMore(false);
    setLegacyError('');
    setLegacyLoadingMore(false);
    setLegacyLoading(true);
    fetchLegacyComparisons({ signal: controller.signal }).finally(() => {
      if (!controller.signal.aborted && legacyAbortRef.current === controller) setLegacyLoading(false);
    });
    return () => controller.abort();
  }, [fetchLegacyComparisons, userInfo?.access_token, view]);

  useEffect(() => {
    if (view !== 'practice' || !selectedSessionId) {
      setSelectedSession(null);
      setSelectedError('');
      return;
    }
    const controller = new AbortController();
    const requestId = ++practiceDetailRequestRef.current;
    setSelectedLoading(true);
    setSelectedError('');
    ensureToken()
      .then((token) => getPracticeSession(selectedSessionId, token, controller.signal))
      .then((session) => {
        if (isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) setSelectedSession(session);
      })
      .catch((err) => {
        if (!isAbortError(err) && isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) {
          setSelectedSession(null);
          setSelectedError(formatUserFacingError(t, err, t('practice_detail_err_fetch')));
        }
      })
      .finally(() => {
        if (isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) setSelectedLoading(false);
      });
    return () => controller.abort();
  }, [ensureToken, selectedSessionId, t, view]);

  const handleLoadMore = async () => {
    const signal = reviewListAbortRef.current?.signal;
    if (!cursor || reviewPageBusyRef.current || !signal || signal.aborted) return;
    reviewPageBusyRef.current = true;
    setLoadingMore(true);
    try {
      await fetchPage(cursor, appliedFilters, signal);
    } finally {
      if (!signal.aborted) {
        reviewPageBusyRef.current = false;
        setLoadingMore(false);
      }
    }
  };

  const handleDraftDirtyChange = useCallback((dirty: boolean) => {
    draftDirtyRef.current = dirty;
  }, []);

  const handleDiscardDraft = () => {
    // A submitted save may still fail after the user moves on; keep its text until it settles.
    if (!activeReviewId || writeLocksRef.current.get(activeReviewId) === 'save') return;
    patchActivity(activeReviewId, { unsaved: null, organizationError: null });
  };

  const handleWithdrawDraft = () => {
    if (!activeReviewId) return;
    // While the save runs its outcome is still needed; drop the text once it settles.
    if (writeLocksRef.current.get(activeReviewId) === 'save') withdrawnSavesRef.current.add(activeReviewId);
    else handleDiscardDraft();
  };

  const confirmLeaveDraft = () => {
    if (!draftDirtyRef.current) return true;
    if (!window.confirm(copy.discardDraft)) return false;
    handleDiscardDraft();
    return true;
  };

  const handleSelectReview = (reviewId: string) => {
    if (activeReviewId && !writeLocksRef.current.has(activeReviewId)) {
      patchActivity(activeReviewId, {
        organizationStatus: '',
        visibilityStatus: '',
        ...(selectedActivity.unsaved ? {} : { organizationError: null }),
      });
    }
    setSelectedReviewId(reviewId);
  };

  const handleViewChange = (nextView: HistoryView) => {
    if (nextView === view || !confirmLeaveDraft()) return;
    setView(nextView);
    const params = new URLSearchParams(searchParams.toString());
    if (nextView === 'reviews') {
      params.delete('view');
    } else {
      params.set('view', nextView);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // A list requested before a write finished may carry the old values.
  const reloadListIfLoading = () => {
    if (reviewListLoadingRef.current) setReloadKey((key) => key + 1);
  };

  const handleSaveOrganization = async (payload: OrganizationPayload) => {
    const signal = sessionAbortRef.current?.signal;
    const reviewId = activeReviewId;
    if (!signal || signal.aborted || !reviewId || writeLocksRef.current.has(reviewId)) return;
    writeLocksRef.current.set(reviewId, 'save');
    withdrawnSavesRef.current.delete(reviewId);
    patchActivity(reviewId, { organizationBusy: true, organizationStatus: '', organizationError: null, unsaved: payload });
    try {
      const token = await ensureTokenRef.current();
      if (signal.aborted) return;
      const meta = await updateOrganizedReviewMeta(reviewId, payload, token);
      if (signal.aborted) return;
      patchReview(reviewId, {
        tags: meta.tags,
        note: meta.note,
        favorite: meta.favorite,
        gallery_visible: meta.gallery_visible,
        gallery_audit_status: meta.gallery_audit_status,
        gallery_added_at: meta.gallery_added_at,
      });
      patchActivity(reviewId, { organizationStatus: 'saved', unsaved: null });
      reloadListIfLoading();
    } catch (err) {
      if (signal.aborted) return;
      patchActivity(reviewId, {
        organizationError: { cause: err },
        ...(withdrawnSavesRef.current.has(reviewId) ? { unsaved: null } : {}),
      });
    } finally {
      if (!signal.aborted) {
        writeLocksRef.current.delete(reviewId);
        patchActivity(reviewId, { organizationBusy: false });
      }
    }
  };

  const galleryResultStatus = (result: Pick<ReviewVisibilityResponse, 'gallery_visible' | 'gallery_audit_status' | 'gallery_rejected_reason'>) => {
    if (!result.gallery_visible) return galleryActionCopy.doneRemove;
    if (result.gallery_audit_status === 'approved') return galleryActionCopy.doneApproved;
    if (result.gallery_audit_status === 'rejected') return result.gallery_rejected_reason || galleryActionCopy.doneRejected;
    return galleryActionCopy.donePending;
  };

  const runVisibilityAction = async (reviewId: string, action: Exclude<VisibilityAction, 'refresh'>) => {
    const signal = sessionAbortRef.current?.signal;
    if (!signal || signal.aborted || writeLocksRef.current.has(reviewId)) return;
    writeLocksRef.current.set(reviewId, 'visibility');
    // Outdates any status read that started before this change.
    visibilitySequenceRef.current.set(reviewId, (visibilitySequenceRef.current.get(reviewId) ?? 0) + 1);
    let pendingStatus = '';
    if (action === 'addGallery') pendingStatus = galleryActionCopy.pendingAdd;
    if (action === 'removeGallery') pendingStatus = galleryActionCopy.pendingRemove;
    patchActivity(reviewId, { visibilityBusy: true, visibilityError: null, visibilityStatus: pendingStatus });
    const isGalleryAction = action === 'addGallery' || action === 'removeGallery';
    const finish = (visibility: ReviewVisibilityResponse) => {
      uncertainVisibilityRef.current.delete(reviewId);
      applyVisibility(reviewId, visibility);
      patchActivity(reviewId, { visibilityStatus: isGalleryAction ? galleryResultStatus(visibility) : '' });
      reloadListIfLoading();
    };
    let sent = false;
    let submitted = false;
    try {
      const token = await ensureTokenRef.current();
      if (signal.aborted) return;
      if (uncertainVisibilityRef.current.has(reviewId)) {
        // An earlier change lost its response; never repeat one that already took effect.
        const latest = await getReviewVisibility(reviewId, token);
        if (signal.aborted) return;
        if (visibilityReached(action, latest)) {
          finish(latest);
          return;
        }
        applyVisibility(reviewId, latest);
      }
      sent = true;
      let visibility: ReviewVisibilityResponse;
      if (action === 'revokeShare') {
        visibility = await revokeReviewShare(reviewId, token);
      } else if (action === 'stopAll') {
        visibility = await disableReviewPublicVisibility(reviewId, token);
      } else {
        if (action === 'createShare') {
          await createOrganizedReviewShare(reviewId, token);
          if (signal.aborted) return;
          patchReview(reviewId, { is_shared: true });
        } else {
          const meta = action === 'addGallery'
            ? await updateOrganizedReviewMeta(reviewId, { gallery_visible: true }, token)
            : await updateOrganizedReviewMeta(reviewId, { gallery_visible: false }, token);
          if (signal.aborted) return;
          patchReview(reviewId, {
            favorite: meta.favorite,
            gallery_visible: meta.gallery_visible,
            gallery_audit_status: meta.gallery_audit_status,
            gallery_added_at: meta.gallery_added_at,
          });
          patchActivity(reviewId, { visibilityStatus: galleryResultStatus(meta) });
        }
        submitted = true;
        visibility = await getReviewVisibility(reviewId, token);
      }
      if (signal.aborted) return;
      finish(visibility);
    } catch (err) {
      if (signal.aborted) return;
      if (submitted) {
        // The change went through, so the earlier status is known to be wrong.
        uncertainVisibilityRef.current.delete(reviewId);
        patchActivity(reviewId, { visibility: null, visibilityError: { action: 'refresh', cause: err, submitted: true } });
        reloadListIfLoading();
      } else {
        let latest: ReviewVisibilityResponse | null = null;
        if (sent) {
          // The change may have taken effect without a response. Ask before reporting a failure.
          uncertainVisibilityRef.current.add(reviewId);
          try {
            latest = await getReviewVisibility(reviewId, await ensureTokenRef.current());
          } catch {
            // Still unknown; the panel offers no change until the status loads.
          }
          if (signal.aborted) return;
        }
        if (latest && visibilityReached(action, latest)) {
          finish(latest);
          return;
        }
        if (latest) applyVisibility(reviewId, latest);
        else if (uncertainVisibilityRef.current.has(reviewId)) patchActivity(reviewId, { visibility: null });
        patchActivity(reviewId, { visibilityStatus: '', visibilityError: { action, cause: err } });
      }
    } finally {
      if (!signal.aborted) {
        writeLocksRef.current.delete(reviewId);
        patchActivity(reviewId, { visibilityBusy: false });
      }
    }
  };

  const runSelectedVisibilityAction = async (action: VisibilityAction) => {
    if (!activeReviewId || selectedBusy) return;
    if (action === 'refresh') {
      patchActivity(activeReviewId, { visibilityStatus: '' });
      await loadVisibility(activeReviewId, { manual: true });
    } else {
      await runVisibilityAction(activeReviewId, action);
    }
  };

  const retryVisibilityAction = async (action: VisibilityAction) => {
    if (!activeReviewId || selectedBusy) return;
    if (action !== 'addGallery' && action !== 'createShare') {
      await runSelectedVisibilityAction(action);
      return;
    }
    // Making work public again needs a fresh decision, so a retry only checks the status.
    const reviewId = activeReviewId;
    const latest = await loadVisibility(reviewId, { manual: true });
    const current = currentViewRef.current;
    if (action === 'addGallery' && latest && !latest.gallery_visible
      && current.view === 'reviews' && current.activeReviewId === reviewId) {
      setGalleryConfirmReviewId(reviewId);
    }
  };

  const handleAddGallery = (reviewId: string) => {
    setGalleryConfirmReviewId(null);
    void runVisibilityAction(reviewId, 'addGallery');
  };

  const handleConfirmDeleteReview = async () => {
    const signal = reviewListAbortRef.current?.signal;
    const target = deleteTarget;
    if (!signal || signal.aborted || !target || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    setDeleteFeedback('');
    try {
      const token = await ensureToken();
      if (signal.aborted) return;
      await deleteReview(target.review_id, token);
      void evictReviewThumbnailCache(target.photo_id);
      void evictPhotoPreviewCache(target.photo_id);
      if (signal.aborted) return;
      setItems((prev) => prev.filter((entry) => entry.review_id !== target.review_id));
      setSelectedReviewId((current) => (current === target.review_id ? null : current));
      setDeleteTarget(null);
      setDeleteFeedback(t('delete_review_done'));
    } catch (err) {
      if (signal.aborted || isAbortError(err)) return;
      setDeleteError(formatUserFacingError(t, err, t('delete_review_error')));
    } finally {
      if (!signal.aborted) setDeleteBusy(false);
    }
  };

  const handlePracticeLoadMore = async () => {
    if (!practiceCursor || practiceLoadingMore) return;
    practiceListAbortRef.current?.abort();
    const controller = new AbortController();
    practiceListAbortRef.current = controller;
    setPracticeLoadingMore(true);
    await fetchPracticePage({ cursor: practiceCursor, signal: controller.signal, reset: false });
    if (!controller.signal.aborted && practiceListAbortRef.current === controller) setPracticeLoadingMore(false);
  };

  const handlePracticeRetry = () => startPracticeList(true);

  const handleLegacyRetry = async () => {
    legacyAbortRef.current?.abort();
    const controller = new AbortController();
    legacyAbortRef.current = controller;
    setLegacyRetakes([]);
    setLegacyCursor(null);
    setLegacyHasMore(false);
    setLegacyError('');
    setLegacyLoadingMore(false);
    setLegacyLoading(true);
    await fetchLegacyComparisons({ signal: controller.signal });
    if (!controller.signal.aborted && legacyAbortRef.current === controller) setLegacyLoading(false);
  };

  const handleLegacyLoadMore = async () => {
    if (!legacyCursor || legacyLoadingMore) return;
    legacyAbortRef.current?.abort();
    const controller = new AbortController();
    legacyAbortRef.current = controller;
    setLegacyLoadingMore(true);
    await fetchLegacyComparisons({ cursor: legacyCursor, signal: controller.signal });
    if (!controller.signal.aborted && legacyAbortRef.current === controller) setLegacyLoadingMore(false);
  };

  const handleSummaryRetry = startPracticeSummary;

  const handleDetailRetry = () => {
    setSelectedSessionId((current) => (current ? `${current}` : current));
    if (selectedSessionId) {
      const controller = new AbortController();
      const requestId = ++practiceDetailRequestRef.current;
      setSelectedLoading(true);
      setSelectedError('');
      ensureToken()
        .then((token) => getPracticeSession(selectedSessionId, token, controller.signal))
        .then((session) => {
          if (isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) setSelectedSession(session);
        })
        .catch((err) => {
          if (!isAbortError(err) && isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) {
            setSelectedSession(null);
            setSelectedError(formatUserFacingError(t, err, t('practice_detail_err_fetch')));
          }
        })
        .finally(() => {
          if (isFreshPracticeRequest(requestId, practiceDetailRequestRef.current, controller.signal)) setSelectedLoading(false);
        });
    }
  };

  const handleApplyFilters = () => {
    // Unchanged filters load nothing, so the draft is not at stake.
    if (draftFilters === appliedFilters || !confirmLeaveDraft()) return;
    setAppliedFilters(draftFilters);
  };

  const handleResetFilters = () => {
    if (appliedFilters !== EMPTY_FILTERS && !confirmLeaveDraft()) return;
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  };

  const handleLifecycle = async (sessionId: string, lifecycle: PracticeLifecycle) => {
    const signal = sessionAbortRef.current?.signal;
    if (!signal || signal.aborted || lifecycleBusyId) return;
    setLifecycleBusyId(sessionId);
    setLifecycleError(null);
    try {
      const token = await ensureTokenRef.current();
      if (signal.aborted) return;
      const session = await updatePracticeSession(sessionId, { lifecycle }, token);
      if (signal.aborted) return;
      setSelectedSession((current) => (current?.session_id === sessionId ? session : current));
      setPracticeItems((prev) => prev.map((item) => (item.session_id === sessionId ? { ...item, lifecycle: session.lifecycle } : item)));
      if (currentViewRef.current.view === 'practice') {
        // Filters may have changed meanwhile; take over a first load that is still running.
        startPracticeList(practiceLoadingRef.current);
        startPracticeSummary();
      }
    } catch (err) {
      if (signal.aborted) return;
      setLifecycleError({ sessionId, lifecycle, message: formatUserFacingError(t, err, t('practice_err_update')) });
    } finally {
      if (!signal.aborted) setLifecycleBusyId(null);
    }
  };

  return (
    <div className="min-h-screen">
      {galleryConfirmReviewId && (
        <GalleryConfirmDialog
          onClose={() => {
            setGalleryConfirmReviewId(null);
          }}
          onConfirm={() => handleAddGallery(galleryConfirmReviewId)}
          actionBusy={activity[galleryConfirmReviewId]?.visibilityBusy ? 'gallery' : null}
          galleryActionCopy={galleryActionCopy}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          label={t('delete_review_dialog_label')}
          title={t('delete_review_dialog_title')}
          body={t('delete_review_dialog_body')}
          consequences={[
            t('delete_review_consequence_irreversible'),
            t('delete_review_consequence_original'),
            t('delete_review_consequence_public'),
          ]}
          cancelLabel={t('delete_cancel')}
          confirmLabel={t('delete_review_confirm')}
          busyLabel={t('delete_review_busy')}
          busy={deleteBusy}
          error={deleteError}
          onClose={() => {
            if (!deleteBusy) {
              setDeleteTarget(null);
              setDeleteError('');
            }
          }}
          onConfirm={() => void handleConfirmDeleteReview()}
        />
      )}

      <div className="mx-auto max-w-task px-4 py-6 sm:px-6 sm:py-8 animate-fade-in">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="ui-eyebrow mb-2">
              {t('account_reviews_label')}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl">{view === 'practice' ? t('practice_journal_headline') : t('account_reviews_headline')}</h1>
          </div>
          <Link
            href="/retake"
            className="ui-action-secondary w-fit border-sage/35 px-4 py-2.5 text-sm text-sage hover:bg-sage/10"
          >
            <Repeat2 size={14} />
            {retakeCopy.historyCta}
          </Link>
        </div>

        <ActiveTasks kind="review" />
        <div className="mb-3 inline-flex rounded-control border border-border bg-raised p-1">
          <button
            type="button"
            onClick={() => handleViewChange('reviews')}
            className={`rounded-md px-4 py-2 text-sm transition-colors ${view === 'reviews' ? 'bg-gold text-void' : 'text-ink-muted hover:text-ink'}`}
          >
            {t('history_tab_reviews')}
          </button>
          <button
            type="button"
            onClick={() => handleViewChange('practice')}
            className={`rounded-md px-4 py-2 text-sm transition-colors ${view === 'practice' ? 'bg-gold text-void' : 'text-ink-muted hover:text-ink'}`}
          >
            {t('history_tab_practice')}
          </button>
        </div>

        {view === 'reviews' ? (
          <>
            <section className="ui-panel mb-4 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                <label className="min-w-0 flex-1 space-y-2 text-xs text-ink-muted">
                  <span>{locale === 'zh' ? '搜索点评' : locale === 'ja' ? '講評を検索' : 'Search critiques'}</span>
                  <input
                    type="search"
                    maxLength={100}
                    value={draftFilters.q}
                    onChange={(event) =>
                      setDraftFilters((prev) => ({ ...prev, q: event.target.value }))
                    }
                    className="min-h-10 w-full min-w-0 rounded-control border border-border bg-void/60 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-gold/40"
                  />
                </label>
                <label className="min-w-0 flex-1 space-y-2 text-xs text-ink-muted">
                  <span>{locale === 'zh' ? '标签' : locale === 'ja' ? 'タグ' : 'Tag'}</span>
                  <input
                    type="search"
                    value={draftFilters.tag}
                    onChange={(event) =>
                      setDraftFilters((prev) => ({ ...prev, tag: event.target.value }))
                    }
                    className="min-h-10 w-full min-w-0 rounded-control border border-border bg-void/60 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-gold/40"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    disabled={hasInvalidDate}
                    className="ui-action-primary px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copy.apply}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="ui-action-secondary px-4 py-2 text-sm"
                  >
                    {copy.reset}
                  </button>
                </div>
              </div>

              <details className="mt-3 rounded-control border border-border-subtle bg-void/30 px-3 py-2" open={hasInvalidDate}>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-ink">
                  <SlidersHorizontal size={15} className="text-gold" />
                  <span>{copy.filtersLabel}</span>
                </summary>

                <div className="mt-3 grid gap-3 xl:grid-cols-2 2xl:grid-cols-[minmax(0,1.28fr)_minmax(0,1.28fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.05fr)]">
                  <DateFilterField
                    label={copy.from}
                    value={draftFilters.createdFrom}
                    error={createdFromInvalid ? copy.invalidDate : undefined}
                    onChange={(value) =>
                      setDraftFilters((prev) => ({ ...prev, createdFrom: value }))
                    }
                  />

                  <DateFilterField
                    label={copy.to}
                    value={draftFilters.createdTo}
                    error={createdToInvalid ? copy.invalidDate : undefined}
                    onChange={(value) =>
                      setDraftFilters((prev) => ({ ...prev, createdTo: value }))
                    }
                  />

                  <label className="min-w-0 space-y-2 text-xs text-ink-muted">
                    <span>{copy.minScore}</span>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={draftFilters.minScore}
                      onChange={(event) =>
                        setDraftFilters((prev) => ({ ...prev, minScore: event.target.value }))
                      }
                      className="min-h-10 w-full min-w-0 rounded-control border border-border bg-void/60 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-gold/40"
                    />
                  </label>

                  <label className="min-w-0 space-y-2 text-xs text-ink-muted">
                    <span>{copy.maxScore}</span>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={draftFilters.maxScore}
                      onChange={(event) =>
                        setDraftFilters((prev) => ({ ...prev, maxScore: event.target.value }))
                      }
                      className="min-h-10 w-full min-w-0 rounded-control border border-border bg-void/60 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-gold/40"
                    />
                  </label>

                  <label className="min-w-0 space-y-2 text-xs text-ink-muted">
                    <span>{copy.imageType}</span>
                    <select
                      value={draftFilters.imageType}
                      onChange={(event) =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          imageType: event.target.value as '' | ImageType,
                        }))
                      }
                      className="min-h-10 w-full min-w-0 rounded-control border border-border bg-void/60 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-gold/40"
                    >
                      <option value="">{copy.allTypes}</option>
                      {IMAGE_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {getImageTypeLabel(locale, type)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </details>
            </section>

            {deleteFeedback && (
              <div role="status" className="mb-4 rounded-control border border-sage/25 bg-sage/5 px-4 py-3 text-sm text-sage">
                {deleteFeedback}
              </div>
            )}

            {loading ? (
              <ReviewHistorySkeletonList />
            ) : listError ? (
              <div role="alert" className="flex items-center justify-between gap-3 rounded border border-rust/20 bg-rust/5 px-4 py-3 text-sm text-rust">
                <span className="inline-flex items-center gap-2"><AlertCircle size={14} className="shrink-0" />{describeFailure(copy.loadFailed, listError.cause)}</span>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="ui-action-secondary shrink-0 px-3 py-1.5 text-xs">
                  {t('reviews_err_retry')}
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="ui-panel space-y-3 px-6 py-16 text-center">
                <p className="text-sm text-ink-subtle">{t('reviews_empty')}</p>
                <Link
                  href="/workspace"
                  className="ui-action-primary px-3 py-1.5 text-xs"
                >
                  {t('reviews_empty_cta')}
                  <ChevronRight size={11} />
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {items.map((item) => (
                    <ReviewCard
                      key={item.review_id}
                      item={item}
                      deleteBusy={deleteBusy}
                      onDelete={(target) => {
                        setDeleteError('');
                        setDeleteFeedback('');
                        setDeleteTarget(target);
                      }}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    {loadMoreError && (
                      <p role="alert" className="mb-3 text-sm text-rust">{describeFailure(copy.loadMoreFailed, loadMoreError.cause)}</p>
                    )}
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="ui-action-secondary mx-auto px-5 py-2 text-sm disabled:opacity-50"
                    >
                      {loadingMore && <RefreshCw size={13} className="animate-spin" />}
                      {loadingMore ? t('reviews_loading_more') : loadMoreError ? t('reviews_err_retry') : t('reviews_load_more')}
                    </button>
                  </div>
                )}
              </>
            )}

            {!loading && !listError && items.length > 0 && (
              <div className="mt-8 space-y-3">
                <details open className="rounded-card border border-border-subtle bg-raised/60">
                  <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-ink">
                    {reviewSectionCopy.organize}
                  </summary>
                  <div className="space-y-4 border-t border-border-subtle p-4">
                    <ReviewOrganizationPanel
                      item={selectedReview}
                      items={items}
                      locale={locale}
                      busy={selectedBusy}
                      status={selectedActivity.organizationStatus ?? ''}
                      error={selectedActivity.organizationError ? describeFailure(selectedActivity.unsaved ? copy.saveFailed : copy.saveUnconfirmed, selectedActivity.organizationError.cause) : ''}
                      unsaved={selectedActivity.unsaved}
                      onSelect={handleSelectReview}
                      onSave={handleSaveOrganization}
                      onDirtyChange={handleDraftDirtyChange}
                      onDiscard={handleDiscardDraft}
                      onWithdraw={handleWithdrawDraft}
                    />
                    <ReviewVisibilityPanel
                      item={selectedReview}
                      originalExpired={selectedReview?.photo_url === null}
                      locale={locale}
                      visibility={selectedActivity.visibility ?? null}
                      busy={selectedBusy}
                      error={visibilityFailure
                        ? describeFailure(visibilityFailure.submitted ? copy.readbackFailed : visibilityFailureLeads[visibilityFailure.action], visibilityFailure.cause)
                        : ''}
                      status={selectedActivity.visibilityStatus}
                      onStatus={(status) => {
                        if (activeReviewId) patchActivity(activeReviewId, { visibilityStatus: status });
                      }}
                      onRefresh={() => void runSelectedVisibilityAction('refresh')}
                      onRetry={visibilityFailure && visibilityFailure.action !== 'refresh'
                        ? () => void retryVisibilityAction(visibilityFailure.action)
                        : undefined}
                      onCreateShare={() => runSelectedVisibilityAction('createShare')}
                      onRevokeShare={() => runSelectedVisibilityAction('revokeShare')}
                      onRemoveGallery={() => runSelectedVisibilityAction('removeGallery')}
                      onStopAll={() => runSelectedVisibilityAction('stopAll')}
                      onAddGallery={() => {
                        if (activeReviewId && !selectedBusy) setGalleryConfirmReviewId(activeReviewId);
                      }}
                      galleryRequiresSignIn={plan === 'guest'}
                    />
                  </div>
                </details>

                <details className="rounded-card border border-border-subtle bg-raised/60">
                  <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-ink">
                    {reviewSectionCopy.retake}
                  </summary>
                  <div className="border-t border-border-subtle p-4">
                    <RetakeProgressPanel items={items} locale={locale} />
                  </div>
                </details>

                <details className="rounded-card border border-border-subtle bg-raised/60">
                  <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-ink">
                    {reviewSectionCopy.growth}
                  </summary>
                  <div className="border-t border-border-subtle p-4">
                    <ReviewGrowthPanel
                      growthCopy={growthCopy}
                      practiceThemeCopy={practiceThemeCopy}
                      growthSnapshot={growthSnapshot}
                      dimensionLabels={dimensionLabels}
                      locale={locale}
                    />
                  </div>
                </details>

                {plan !== 'pro' && (
                  <details className="rounded-card border border-border-subtle bg-raised/60">
                    <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-ink">
                      {reviewSectionCopy.pro}
                    </summary>
                    <div className="border-t border-border-subtle p-4">
                      <ProPromoCard
                        plan={plan === 'guest' ? 'guest' : 'free'}
                        scene="usage"
                        title={historyPromoCopy.title}
                        body={historyPromoCopy.body}
                        fallbackRedirectUrl="/account/reviews"
                      />
                    </div>
                  </details>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <section className="ui-panel mb-4 p-4">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-ink">
                  <SlidersHorizontal size={15} className="text-gold" />
                  <span>{t('practice_filters_label')}</span>
                </summary>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                <label className="space-y-2 text-xs text-ink-muted">
                  <span>{t('practice_filter_lifecycle')}</span>
                  <select
                    value={practiceFilters.lifecycle}
                    onChange={(event) => setPracticeFilters((prev) => ({ ...prev, lifecycle: event.target.value as PracticeFilters['lifecycle'] }))}
                    className="min-h-11 w-full rounded-control border border-border bg-void/60 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold/40"
                  >
                    <option value="all">{t('practice_filter_all')}</option>
                    {(['active', 'completed', 'archived'] as PracticeLifecycle[]).map((item) => (
                      <option key={item} value={item}>{practiceLabels.lifecycle[item]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-xs text-ink-muted">
                  <span>{t('practice_filter_dimension')}</span>
                  <select
                    value={practiceFilters.dimension}
                    onChange={(event) => setPracticeFilters((prev) => ({ ...prev, dimension: event.target.value as PracticeFilters['dimension'] }))}
                    className="min-h-11 w-full rounded-control border border-border bg-void/60 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold/40"
                  >
                    <option value="all">{t('practice_filter_all')}</option>
                    {PRACTICE_DIMENSIONS.map((item) => (
                      <option key={item} value={item}>{dimensionLabels[item]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-xs text-ink-muted">
                  <span>{t('practice_filter_kind')}</span>
                  <select
                    value={practiceFilters.practiceKind}
                    onChange={(event) => setPracticeFilters((prev) => ({ ...prev, practiceKind: event.target.value as PracticeFilters['practiceKind'] }))}
                    className="min-h-11 w-full rounded-control border border-border bg-void/60 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold/40"
                  >
                    <option value="all">{t('practice_filter_all')}</option>
                    {PRACTICE_KINDS.map((item) => (
                      <option key={item} value={item}>{practiceLabels.kind[item]}</option>
                    ))}
                  </select>
                </label>
                </div>
              </details>
            </section>

            {practiceLoading ? (
              <PracticeJournalLoading label={t('practice_loading')} />
            ) : practiceError && practiceItems.length === 0 ? (
              <div className="flex items-center justify-between gap-3 rounded border border-rust/20 bg-rust/5 px-4 py-3 text-sm text-rust">
                <span className="inline-flex items-center gap-2"><AlertCircle size={14} />{practiceError}</span>
                <button type="button" onClick={handlePracticeRetry} className="ui-action-secondary px-3 py-1.5 text-xs">
                  {t('reviews_err_retry')}
                </button>
              </div>
            ) : practiceItems.length === 0 && !selectedSessionId ? (
              <PracticeJournalEmpty copy={{ title: t('practice_empty_title'), body: t('practice_empty_body') }} />
            ) : (
              <>
                {practiceError && (
                  <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded border border-rust/20 bg-rust/5 px-4 py-3 text-sm text-rust">
                    <span className="inline-flex items-center gap-2"><AlertCircle size={14} className="shrink-0" />{practiceError}</span>
                    <button type="button" onClick={handlePracticeRetry} className="ui-action-secondary shrink-0 px-3 py-1.5 text-xs">
                      {t('reviews_err_retry')}
                    </button>
                  </div>
                )}
                {selectedSessionId && !selectedSessionIsListed && (
                  selectedLoading ? (
                    <div className="rounded-card border border-border-subtle bg-raised/70 px-4 py-3 text-sm text-ink-muted">
                      {t('practice_loading')}
                    </div>
                  ) : (
                    <PracticeSessionDetail
                      session={selectedSession}
                      copy={{
                        detailTitle: t('practice_detail_title'),
                        criteria: t('practice_detail_criteria'),
                        timeline: t('practice_detail_timeline'),
                        noAttempts: t('practice_detail_no_attempts'),
                        task: t('practice_detail_task'),
                        review: t('practice_detail_review'),
                        error: t('practice_detail_error'),
                        retry: t('reviews_err_retry'),
                      }}
                      labels={practiceLabels}
                      locale={locale}
                      loading={selectedLoading}
                      error={selectedError}
                      onRetry={handleDetailRetry}
                    />
                  )
                )}

                {practiceItems.length > 0 && (
                  <>
                    <p className="mb-3 text-xs text-ink-subtle">
                      {t('practice_page_count').replace('{count}', String(practiceItems.length))}
                    </p>
                    <div className="space-y-3">
                      {practiceItems.map((item) => (
                        <div key={item.session_id}>
                          <PracticeSessionCard
                            item={item}
                            copy={{
                              attempts: t('practice_card_attempts'),
                              latest: t('practice_card_latest'),
                              continue: t('practice_continue'),
                              viewDetail: t('practice_view_detail'),
                              readonly: t('practice_readonly'),
                              archive: t('practice_archive'),
                              restore: t('practice_restore'),
                              complete: t('practice_complete'),
                            }}
                            labels={practiceLabels}
                            dimensionLabel={(dimension) => dimensionLabels[dimension]}
                            genreLabel={(genre) => formatPracticeGenre(locale, genre)}
                            locale={locale}
                            selected={selectedSessionId === item.session_id}
                            busyLifecycle={lifecycleBusyId !== null}
                            onSelect={() => setSelectedSessionId(item.session_id)}
                            onLifecycle={(lifecycle) => handleLifecycle(item.session_id, lifecycle)}
                          />
                          {lifecycleError?.sessionId === item.session_id && (
                            <div role="alert" className="mt-2 flex items-center justify-between gap-3 rounded border border-rust/20 bg-rust/5 px-4 py-3 text-sm text-rust">
                              <span>{lifecycleError.message}</span>
                              <button
                                type="button"
                                disabled={lifecycleBusyId !== null}
                                onClick={() => void handleLifecycle(item.session_id, lifecycleError.lifecycle)}
                                className="ui-action-secondary shrink-0 px-3 py-1.5 text-xs disabled:opacity-50"
                              >
                                {t('reviews_err_retry')}
                              </button>
                            </div>
                          )}
                          {selectedSessionId === item.session_id && (
                            selectedLoading ? (
                              <div className="mt-3 rounded-card border border-border-subtle bg-raised/70 px-4 py-3 text-sm text-ink-muted">
                                {t('practice_loading')}
                              </div>
                            ) : (
                              <PracticeSessionDetail
                                session={selectedSession}
                                copy={{
                                  detailTitle: t('practice_detail_title'),
                                  criteria: t('practice_detail_criteria'),
                                  timeline: t('practice_detail_timeline'),
                                  noAttempts: t('practice_detail_no_attempts'),
                                  task: t('practice_detail_task'),
                                  review: t('practice_detail_review'),
                                  error: t('practice_detail_error'),
                                  retry: t('reviews_err_retry'),
                                }}
                                labels={practiceLabels}
                                locale={locale}
                                loading={selectedLoading}
                                error={selectedError}
                                onRetry={handleDetailRetry}
                              />
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {practiceHasMore && (
                  <div className="mt-8 text-center">
                    {practiceMoreError && <p role="alert" className="mb-3 text-sm text-rust">{practiceMoreError}</p>}
                    <button
                      onClick={handlePracticeLoadMore}
                      disabled={practiceLoadingMore}
                      className="ui-action-secondary mx-auto px-5 py-2 text-sm disabled:opacity-50"
                    >
                      {practiceLoadingMore && <RefreshCw size={13} className="animate-spin" />}
                      {practiceLoadingMore ? t('reviews_loading_more') : t('reviews_load_more')}
                    </button>
                  </div>
                )}
              </>
            )}
            <div className="mt-8">
              <PracticeSummaryPanel
                summary={practiceSummary}
                copy={{
                  title: t('practice_summary_title'),
                  body: t('practice_summary_body'),
                  sessions: t('practice_summary_sessions'),
                  attempts: t('practice_summary_attempts'),
                  samples: t('practice_summary_samples'),
                  indeterminate: t('practice_summary_indeterminate'),
                  range: t('practice_summary_range'),
                  allScope: t('practice_summary_all_scope'),
                  unavailable: t('practice_summary_unavailable'),
                  loading: t('practice_loading'),
                  retry: t('reviews_err_retry'),
                }}
                labels={practiceLabels}
                locale={locale}
                loading={summaryLoading}
                error={summaryError}
                onRetry={handleSummaryRetry}
              />
            </div>
            <LegacyRetakeList
              items={legacyRetakes}
              copy={{
                title: t('practice_legacy_title'),
                body: t('practice_legacy_body'),
                empty: t('practice_legacy_empty'),
                loading: t('practice_legacy_loading'),
                retry: t('reviews_err_retry'),
                loadMore: t('reviews_load_more'),
                loadingMore: t('reviews_loading_more'),
              }}
              locale={locale}
              loading={legacyLoading}
              error={legacyError}
              hasMore={legacyHasMore}
              loadingMore={legacyLoadingMore}
              onRetry={handleLegacyRetry}
              onLoadMore={handleLegacyLoadMore}
            />
          </>
        )}
      </div>
    </div>
  );
}
