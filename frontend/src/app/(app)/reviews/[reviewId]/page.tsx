'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, ChevronDown, History, Lightbulb, ThumbsDown, ThumbsUp, TrendingDown } from 'lucide-react';
import ProPromoCard from '@/components/marketing/ProPromoCard';
import { useAuth } from '@/lib/auth-context';
import { SkeletonBlock } from '@/components/ui/LoadingSpinner';
import { isDemoReviewId } from '@/lib/demo-review';
import { CountUp } from '@/components/ui/Reveal';
import { useI18n } from '@/lib/i18n';
import { localeToIntlLocale } from '@/lib/locale';
import { stripSoleListMarker } from '@/lib/critique-text';
import {
  CARD_HIGHLIGHT_DURATION_MS,
  DIM_TO_TAGS,
  generateScoreSummary,
  getDimDescByType,
  getEffectiveQuota,
  getScoreLabelColor,
  getScoreLabelKey,
  getWeakestDimKey,
} from '@/lib/review-page-copy';
import { useReviewDetail } from '@/features/reviews/hooks/useReviewDetail';
import { useReviewPhoto } from '@/features/reviews/hooks/useReviewPhoto';
import { usePhotoZoom } from '@/features/reviews/hooks/usePhotoZoom';
import { useReviewActions } from '@/features/reviews/hooks/useReviewActions';
import { resolvePostDeleteReviewHref } from '@/features/reviews/hooks/reviewActionSupport';
import { useReviewUsage } from '@/features/reviews/hooks/useReviewUsage';
import { CritiqueSection } from '@/features/reviews/components/CritiqueSection';
import { GalleryConfirmDialog } from '@/features/reviews/components/GalleryConfirmDialog';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import {
  ReviewMetadataPanel,
  ReviewPhotoPanel,
  ReviewScorePanel,
} from '@/features/reviews/components/ReviewScorePanel';
import { ReviewActionBar } from '@/features/reviews/components/ReviewActionBar';
import { ReviewGrowthLoopPanel } from '@/features/reviews/components/ReviewGrowthLoopPanel';
import { ReviewReferenceGenerationPanel } from '@/features/reviews/components/ReviewReferenceGenerationPanel';
import { ImageZoomOverlay } from '@/features/reviews/components/ImageZoomOverlay';
import { RetakeComparisonPanel } from '@/features/reviews/components/RetakeComparisonPanel';
import { usePracticeExposure } from '@/features/reviews/hooks/usePracticeExposure';
import { buildNextShootChecklist, type NextShootChecklistItem } from '@/lib/review-growth';
import { getProUpgradeTriggerCopy, type ProUpgradeTrigger } from '@/lib/pro-conversion';
import { trackProductEvent } from '@/lib/product-analytics';
import GalleryReviewNeighborNav from '@/components/gallery/GalleryReviewNeighborNav';
import ReviewExportPanel from '@/features/reviews/components/ReviewExportPanel';
import { getReviewExportCardCopy } from '@/features/reviews/helpers/reviewExportPresentation';
import { ReviewOwnerTools } from '@/features/reviews/components/ReviewOwnerTools';
import { ScoreFeedbackWithdrawal } from '@/features/reviews/components/ScoreFeedbackPanel';
import type { ScoreFeedback } from '@/lib/score-feedback';

function getReviewSourceContextCopy(locale: 'zh' | 'en' | 'ja') {
  if (locale === 'ja') {
    return {
      label: '前回の講評',
      title: '元の講評につながる再分析です',
      body: '今回の結果は、以前の講評から続く撮影または修正として記録されています。',
      sourceReview: '元の講評',
      openSource: '元の講評を見る',
    };
  }
  if (locale === 'en') {
    return {
      label: 'Replay Context',
      title: 'This critique is linked to a source review',
      body: 'Use the source review to compare whether the retake or same-photo fix moved the next-shoot goal forward.',
      sourceReview: 'Source review',
      openSource: 'Open source review',
    };
  }
  return {
    label: '上一次点评',
    title: '这次点评已关联来源点评',
    body: '你可以回到来源点评，对照这次复拍或同图修正是否推进了上一轮目标。',
    sourceReview: '来源点评',
    openSource: '查看来源点评',
  };
}

function getReviewHierarchyCopy(locale: 'zh' | 'en' | 'ja') {
  if (locale === 'ja') {
    return {
      strongestLabel: '改善の優先点',
      strongestTitle: '最初に直すべきこと',
      evidenceLabel: '評価の詳細',
      evidenceTitle: '評価の根拠を確認する',
      secondaryLabel: '写真と講評',
      secondaryTitle: '共有・参考画像・写真の情報',
      referenceTool: '参考画像を生成',
      metaTool: '撮影情報',
      exportTool: '共有画像と印刷用レポート',
      exportAction: 'ダウンロードと印刷',
      shareAction: '講評を共有',
    };
  }
  if (locale === 'en') {
    return {
      strongestLabel: 'Priority improvement',
      strongestTitle: 'The first thing to address',
      evidenceLabel: 'Detailed evidence',
      evidenceTitle: 'Inspect the critique evidence',
      secondaryLabel: 'Review record',
      secondaryTitle: 'Sharing, reference images and photo details',
      referenceTool: 'Generate a visual reference',
      metaTool: 'Photo metadata',
      exportTool: 'Share image and print report',
      exportAction: 'Download and print',
      shareAction: 'Share critique',
    };
  }
  return {
    strongestLabel: '优先改进',
    strongestTitle: '最先要处理的问题',
    evidenceLabel: '详细依据',
    evidenceTitle: '查看评分与点评依据',
    secondaryLabel: '点评记录',
    secondaryTitle: '分享、参考图与照片信息',
    referenceTool: '生成参考图',
    metaTool: '拍摄信息',
    exportTool: '分享图片与打印报告',
    exportAction: '下载与打印',
    shareAction: '分享点评',
  };
}

export default function ReviewPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();
  const { userInfo, token } = useAuth();

  const reviewId = params.reviewId as string;
  const requestedBackHref = searchParams.get('back') ?? '/workspace';
  const backHref = /^\/(gallery|account\/(reviews|favorites)|workspace|u\/[A-Za-z0-9_-]+)(?:\?|$)/.test(requestedBackHref)
    ? requestedBackHref : '/workspace';
  const isGalleryBackHref = backHref.startsWith('/gallery');
  const isProfileBackHref = backHref.startsWith('/u/');
  const backLabel = isGalleryBackHref
    ? t('nav_gallery')
    : isProfileBackHref
      ? (locale === 'zh' ? '公开作品主页' : locale === 'ja' ? '公開作品プロフィール' : 'Public portfolio')
    : backHref === '/account/reviews'
      ? t('review_back_history')
      : backHref === '/account/favorites'
        ? t('review_nav_favorites')
        : t('review_back_workspace');

  function handleBackNavigation() {
    if (isGalleryBackHref && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(backHref);
  }

  const [activeDim, setActiveDim] = useState<string | null>(null);
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(null);
  const [exportToolsOpen, setExportToolsOpen] = useState(false);
  const [ownerToolsBusy, setOwnerToolsBusy] = useState(false);
  const [unavailableFeedback, setUnavailableFeedback] = useState<{ reviewId: string; ownerId: string; feedback: ScoreFeedback } | null>(null);
  const [scoreChangedReviewId, setScoreChangedReviewId] = useState<string | null>(null);
  const exportToolsRef = useRef<HTMLDetailsElement | null>(null);

  const { review, setReview, loading, error, initialPhotoUrl } = useReviewDetail(reviewId);
  const recheckExposureRef = usePracticeExposure(
    'practice_result_viewed', review?.practice?.attempt_id, locale,
    Boolean(review?.viewer_is_owner && review.practice?.kind === 'same_image_recheck'),
  );
  const {
    photoUrl, photoError, imgNaturalSize, setImgNaturalSize, handlePhotoError,
  } = useReviewPhoto({ review, setReview, initialPhotoUrl });
  const { zoomOpen, openZoom, closeZoom } = usePhotoZoom({
    reviewId: review?.review_id, available: Boolean(photoUrl && !photoError),
  });
  const {
    galleryConfirmOpen, setGalleryConfirmOpen,
    deleteConfirmOpen, setDeleteConfirmOpen, deleteError,
    actionBusy, actionFeedback, actionError,
    galleryActionCopy, favoriteCopy,
    handleGalleryToggle, submitGalleryToggle,
    handleFavoriteToggle,
    handleDeleteOpen, handleDeleteConfirm,
  } = useReviewActions({
    review,
    setReview,
    onDeleted: () => {
      const targetHref = resolvePostDeleteReviewHref(backHref, userInfo?.plan);
      if (typeof router.replace === 'function') router.replace(targetHref);
      else router.push(targetHref);
      router.refresh?.();
    },
  });
  const { usage, usageError } = useReviewUsage();

  function handleDimClick(dimKey: string) {
    const tags = DIM_TO_TAGS[dimKey];
    if (!tags || tags.length === 0) return;
    for (const tag of tags) {
      const el = document.querySelector<HTMLElement>(`[data-suggestion-tags~="${tag}"]`);
      if (el?.id) {
        setActiveDim(dimKey);
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedCardId(el.id);
          setTimeout(() => setHighlightedCardId(null), CARD_HIGHLIGHT_DURATION_MS);
        }, 150);
        return;
      }
    }
  }

  const isDemoReview = isDemoReviewId(reviewId);
  const UnavailableHeading = isDemoReview ? 'h2' : 'h1';

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-12">
          {!isDemoReview && <h1 className="sr-only">{t('nav_critique')}</h1>}
          <SkeletonBlock className="h-6 w-32 mb-8" />
          <div className="grid lg:grid-cols-[45%_1fr] gap-8">
            <SkeletonBlock className="h-[500px] w-full rounded-lg" />
            <div className="space-y-4">
              <SkeletonBlock className="h-8 w-48" />
              <SkeletonBlock className="h-28 w-full rounded-lg" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-5/6" />
              <SkeletonBlock className="h-4 w-4/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center space-y-4">
          {!isDemoReview && <h1 className="sr-only">{t('nav_critique')}</h1>}
          <AlertCircle size={40} className="text-rust mx-auto" />
          <p className="text-rust text-sm">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mx-auto min-h-11 rounded-sm border border-border px-4 text-xs font-medium text-ink hover:border-ink-muted"
          >
            {t('app_error_retry')}
          </button>
          <button
            onClick={handleBackNavigation}
            className="flex items-center gap-1 text-xs text-ink-subtle hover:text-ink-muted mx-auto"
          >
            <ArrowLeft size={11} /> {t('back_btn')}
          </button>
        </div>
      </div>
    );
  }

  if (!review) return <section className="mx-auto max-w-reading px-5 py-12">
    <UnavailableHeading className="text-xl font-black text-ink">{t('score_feedback_unavailable')}</UnavailableHeading>
    {unavailableFeedback?.reviewId === reviewId && <ScoreFeedbackWithdrawal feedback={unavailableFeedback.feedback} ownerId={unavailableFeedback.ownerId} />}
    <button type="button" className="mt-4 min-h-11 text-sm underline" onClick={handleBackNavigation}>{t('back_btn')}</button>
  </section>;

  const activeReview = review;
  const r = activeReview.result;
  const isPro = activeReview.mode === 'pro';
  const ReviewResultHeading = isDemoReview ? 'h2' : 'h1';
  const displayAdvantage   = isDemoReview ? t('demo_review_advantage') : r.advantage;
  const displayCritique    = isDemoReview ? t('demo_review_critique') : r.critique;
  const displaySuggestions = isDemoReview ? t('demo_review_suggestions') : r.suggestions;
  const resultImageType = r.image_type ?? 'default';
  const SCORE_DIMS = [
    { key: 'composition', label: t('score_composition'), desc: getDimDescByType(locale, resultImageType, 'composition') },
    { key: 'lighting',    label: t('score_lighting'),    desc: getDimDescByType(locale, resultImageType, 'lighting') },
    { key: 'color',       label: t('score_color'),       desc: getDimDescByType(locale, resultImageType, 'color') },
    { key: 'impact',      label: t('score_impact'),      desc: getDimDescByType(locale, resultImageType, 'impact') },
    { key: 'technical',   label: t('score_technical'),   desc: getDimDescByType(locale, resultImageType, 'technical') },
  ];
  const weakestKey = getWeakestDimKey(r.scores);
  const weakestDim = SCORE_DIMS.find((d) => d.key === weakestKey) ?? SCORE_DIMS[0];
  const scoreLabelColor = getScoreLabelColor(r.final_score, r.score_version);
  const scoreLabel = t(getScoreLabelKey(r.final_score, r.score_version));
  const scoreSummary = generateScoreSummary(r.scores, SCORE_DIMS, locale);
  const { remaining: quotaRemaining, total: quotaTotal } = getEffectiveQuota(usage, isPro ? 'pro' : 'flash');
  const isLowQuota = quotaRemaining !== null && quotaTotal !== null && quotaTotal > 0
    && (quotaRemaining <= 2 || quotaRemaining / quotaTotal <= 0.2);
  const plan = userInfo?.plan ?? 'guest';
  const canManageReview = Boolean(review.viewer_is_owner);
  const showPersonalActions = !isGalleryBackHref;
  const showOwnerActions = canManageReview;
  // A local preview may still exist after the server removes the original.
  const originalExpired = activeReview.photo_url === null;
  const isLowScore = r.final_score < 5.0;
  const nextShootChecklist = buildNextShootChecklist(displaySuggestions, 3, r.scores);
  const visualReferenceBrief = r.comparison
    ? [
        r.comparison.visual_reference_prompt,
        ...r.comparison.next_actions
          .slice(0, 3)
          .map((item) => `${item.dimension}: ${item.action} Success check: ${item.success_check}`),
      ].join('\n')
    : displaySuggestions;
  const sourceContextCopy = getReviewSourceContextCopy(locale);
  const hierarchyCopy = getReviewHierarchyCopy(locale);
  const strongestFinding = stripSoleListMarker(r.comparison?.summary || displayCritique);
  const isGoalPracticeReview = Boolean(
    r.comparison &&
    activeReview.practice?.session_id &&
    (activeReview.goal_assessment || r.goal_assessment || r.comparison.goal_assessment)
  );

  function handleUploadNextRound(practiceKind: 'capture_retake' | 'edit_revision') {
    const primaryAction = nextShootChecklist[0];
    if (primaryAction) {
      void trackProductEvent('next_shoot_action_clicked', {
        token: token ?? undefined,
        pagePath: `/reviews/${activeReview.review_id}`,
        locale,
        metadata: {
          review_id: activeReview.review_id,
          photo_id: activeReview.photo_id,
          mode: activeReview.mode,
          image_type: activeReview.image_type ?? activeReview.result.image_type ?? 'default',
          dimension: primaryAction.dimension,
          action_index: 1,
          action_title: primaryAction.title,
          retake_intent: 'new_photo_retake',
          trigger: practiceKind === 'edit_revision' ? 'edited_photo_panel' : 'new_photo_panel',
        },
      });
    }
    const nextParams = new URLSearchParams({
      source_review_id: activeReview.review_id,
      mode: activeReview.mode,
      image_type: activeReview.image_type ?? activeReview.result.image_type ?? 'default',
      retake_intent: 'new_photo_retake',
      practice_kind: practiceKind,
    });
    if (primaryAction) {
      nextParams.set('next_shoot_action', primaryAction.detail || primaryAction.title);
      nextParams.set('next_shoot_dimension', primaryAction.dimension);
    }
    router.push(`/workspace?${nextParams.toString()}`);
  }

  function handleUploadEditedRound() {
    handleUploadNextRound('edit_revision');
  }

  function handleUploadNewRound() {
    handleUploadNextRound('capture_retake');
  }

  function handleChecklistAction(item: NextShootChecklistItem, index: number) {
    void trackProductEvent('next_shoot_action_clicked', {
      token: token ?? undefined,
      pagePath: `/reviews/${activeReview.review_id}`,
      locale,
      metadata: {
        review_id: activeReview.review_id,
        photo_id: activeReview.photo_id,
        mode: activeReview.mode,
        image_type: activeReview.image_type ?? activeReview.result.image_type ?? 'default',
        dimension: item.dimension,
        action_index: index + 1,
        action_title: item.title,
        retake_intent: 'new_photo_retake',
        trigger: 'checklist_item',
      },
    });
    const nextParams = new URLSearchParams({
      source_review_id: activeReview.review_id,
      mode: activeReview.mode,
      image_type: activeReview.image_type ?? activeReview.result.image_type ?? 'default',
      retake_intent: 'new_photo_retake',
      practice_kind: 'capture_retake',
      next_shoot_action: item.detail || item.title,
      next_shoot_dimension: item.dimension,
    });
    router.push(`/workspace?${nextParams.toString()}`);
  }

  function handleOpenExportTools() {
    setExportToolsOpen(true);
    window.requestAnimationFrame(() => {
      exportToolsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      exportToolsRef.current?.querySelector('summary')?.focus({ preventScroll: true });
    });
  }

  function handleOpenSharing() {
    void trackProductEvent('share_clicked', {
      token: token ?? undefined,
      pagePath: `/reviews/${activeReview.review_id}`,
      locale,
      metadata: { review_id: activeReview.review_id, mode: activeReview.mode },
    });
    const sharing = document.getElementById('review-share-link') ?? document.getElementById('review-sharing');
    sharing?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    sharing?.focus({ preventScroll: true });
  }

  const practiceRecordSessionId = activeReview.practice?.session_id ?? activeReview.practice_session_id ?? null;
  const practiceRecordHref = practiceRecordSessionId
    ? `/account/reviews?view=practice&session_id=${encodeURIComponent(practiceRecordSessionId)}`
    : null;
  const practiceRecordCopy = locale === 'zh'
    ? {
        title: '已保存到练习记录',
        body: '这次结果已经挂到对应练习，会出现在练习记录里，后续对比和回看都从那里继续。',
        cta: '查看这次练习',
      }
    : locale === 'ja'
      ? {
          title: '練習記録に保存済み',
          body: 'この結果は対応する練習に保存されました。以後の比較と振り返りは練習記録から続けられます。',
          cta: 'この練習を見る',
        }
      : {
          title: 'Saved to practice history',
          body: 'This result is attached to its practice record, so future comparisons and review continue from that history.',
          cta: 'View this practice',
        };

  const reviewPromoTrigger: ProUpgradeTrigger =
    plan === 'guest'
      ? 'guest_save'
      : isLowQuota
        ? 'quota_floor'
        : isLowScore
          ? 'deeper_result'
          : 'retake_compare';
  const reviewPromoCopy = getProUpgradeTriggerCopy(locale, reviewPromoTrigger, {
    remaining: quotaRemaining,
  });

  return (
    <div className="min-h-screen">
      {galleryConfirmOpen && !originalExpired && (
        <GalleryConfirmDialog
          onClose={() => setGalleryConfirmOpen(false)}
          onConfirm={() => submitGalleryToggle(true)}
          actionBusy={actionBusy}
          galleryActionCopy={galleryActionCopy}
        />
      )}

      {showOwnerActions && deleteConfirmOpen && (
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
          busy={actionBusy === 'delete'}
          error={deleteError}
          onClose={() => setDeleteConfirmOpen(false)}
          onConfirm={() => void handleDeleteConfirm()}
        />
      )}

      <div
        ref={recheckExposureRef}
        className={`mx-auto max-w-workspace px-5 sm:px-6 ${isDemoReview ? 'py-6 sm:py-8' : 'py-10 sm:py-12'}`}
      >
        <button
          type="button"
          onClick={handleBackNavigation}
          className="mb-6 flex min-h-11 items-center gap-2 rounded-control px-2 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          {backLabel}
        </button>

        {usageError && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-control border border-rust/25 bg-rust/5 px-4 py-3 text-sm text-rust">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{usageError}</span>
          </div>
        )}

        {showOwnerActions && practiceRecordHref && (
          <div className="ui-panel mb-6 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-sage">{practiceRecordCopy.title}</p>
                <p className="mt-1 text-sm leading-6 text-ink-muted">{practiceRecordCopy.body}</p>
              </div>
              <Link
                href={practiceRecordHref}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-control border border-sage/25 px-3 py-2 text-sm font-semibold text-sage transition-colors hover:border-sage/45 hover:bg-sage/10"
              >
                {practiceRecordCopy.cta}
              </Link>
            </div>
          </div>
        )}

        {isGoalPracticeReview && r.comparison && (
          <div className="mb-6">
            <RetakeComparisonPanel review={activeReview} locale={locale} />
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:gap-8">
          <ReviewPhotoPanel
            photoUrl={photoUrl}
            photoError={photoError}
            originalExpired={originalExpired}
            onImgLoad={setImgNaturalSize}
            onPhotoError={handlePhotoError}
            onZoomOpen={openZoom}
          />

          <div className="min-w-0 space-y-5">
            <header>
              <p className="ui-eyebrow">{t('review_page_label')}</p>
              <ReviewResultHeading className="mt-2 text-3xl font-black leading-tight text-ink sm:text-4xl">
                {t('review_page_headline')}
              </ReviewResultHeading>
              {!isGoalPracticeReview && (
                <div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3 border-b border-border-subtle pb-5">
                  <p className="font-display text-7xl font-black leading-[0.85] text-ink [font-variant-numeric:tabular-nums] sm:text-8xl">
                    <span className="sr-only">{t('demo_final_score')} </span>
                    <CountUp value={r.final_score} />
                  </p>
                  <div className="min-w-0 pb-1">
                    <p className={`text-xl font-semibold leading-none ${scoreLabelColor}`}>{scoreLabel}</p>
                    <p className="mt-2 text-sm leading-6 text-ink-muted">{scoreSummary}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                      <span className={review.mode === 'pro' ? 'font-medium text-gold' : 'text-ink-muted'}>
                        {review.mode === 'pro' ? 'Pro' : 'Flash'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-sage">
                        <span aria-hidden="true">✓</span>{t('status_succeeded')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(review.created_at).toLocaleDateString(localeToIntlLocale(locale))}</span>
                    </div>
                  </div>
                </div>
              )}
            </header>

            {showOwnerActions && (
              <div className="space-y-3 border-y border-border-subtle py-4">
                {originalExpired && (
                  <div className="space-y-3">
                    <p className="text-sm leading-6 text-ink-muted">{t('review_expired_actions')}</p>
                    <Link href="/workspace" className="ui-action-primary px-4 py-2 text-sm">
                      {t('review_btn_upload_next')}
                    </Link>
                  </div>
                )}
                <ReviewActionBar
                  review={review}
                  showOwnerActions={showOwnerActions}
                  showGuestHistoryLink={userInfo?.plan === 'guest'}
                  locale={locale}
                  actionBusy={actionBusy ?? (ownerToolsBusy ? 'visibility' : null)}
                  favoriteCopy={favoriteCopy}
                  exportLabel={originalExpired ? getReviewExportCardCopy(locale).printReport : hierarchyCopy.exportAction}
                  shareLabel={hierarchyCopy.shareAction}
                  onGalleryToggle={handleGalleryToggle}
                  onFavoriteToggle={handleFavoriteToggle}
                  onShareLink={handleOpenSharing}
                  onExportSummary={handleOpenExportTools}
                  onDeleteReview={handleDeleteOpen}
                  t={t}
                />
                {actionError && (
                  <div role="alert" className="rounded-control border border-rust/25 bg-rust/5 px-4 py-3 text-sm text-rust">
                    {actionError}
                  </div>
                )}
                {/* One reserved line, so a confirmation appearing does not push the critique down. */}
                <p role="status" className="min-h-5 text-sm leading-5 text-sage">{actionError ? '' : actionFeedback}</p>
              </div>
            )}

            {!isGoalPracticeReview && (
              <>
                <section className="rounded-card bg-gold/10 p-5 sm:p-6" aria-labelledby="review-strongest-finding-title">
                  <div className="flex items-center gap-2 text-gold">
                    <TrendingDown size={16} aria-hidden="true" />
                    <p className="text-xs font-semibold uppercase tracking-[0.16em]">{hierarchyCopy.strongestLabel}</p>
                  </div>
                  <h2 id="review-strongest-finding-title" className="mt-2 text-2xl font-black leading-snug text-ink">
                    {hierarchyCopy.strongestTitle}
                  </h2>
                  <p className="mt-2 text-[0.9375rem] leading-7 text-ink">{strongestFinding}</p>
                  <p className="mt-3 text-xs text-ink-subtle">
                    {t('review_score_lowest')}: <span className="font-medium text-rust">{weakestDim.label}</span>
                  </p>
                </section>

              </>
            )}
          </div>
        </div>

        {activeReview.source_review_id && !r.comparison && (
          <section className="mt-6 rounded-card border border-sage/25 bg-sage/10 p-5" aria-labelledby="review-source-context-title">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sage">
              <History size={15} aria-hidden="true" />
              <span>{sourceContextCopy.label}</span>
            </div>
            <h2 id="review-source-context-title" className="mt-2 text-xl font-semibold text-ink">{sourceContextCopy.title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{sourceContextCopy.body}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-border-subtle bg-surface/70 px-3 py-1.5 text-ink-subtle">
                {sourceContextCopy.sourceReview}: {activeReview.source_review_id}
              </span>
              <Link
                href={`/reviews/${activeReview.source_review_id}?back=/reviews/${activeReview.review_id}`}
                className="inline-flex min-h-11 items-center rounded-control border border-sage/35 px-3 py-2 font-semibold text-sage transition-colors hover:bg-sage/10"
              >
                {sourceContextCopy.openSource}
              </Link>
            </div>
          </section>
        )}

        <section className="mt-12" aria-labelledby="review-evidence-title">
          <p className="ui-eyebrow">{hierarchyCopy.evidenceLabel}</p>
          <h2 id="review-evidence-title" className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            {hierarchyCopy.evidenceTitle}
          </h2>

          <div className="mt-6 space-y-6">
            {scoreChangedReviewId === reviewId && <p role="status" className="text-sm text-ink-muted">{t('score_feedback_score_changed')}</p>}
            {r.comparison && !isGoalPracticeReview && <RetakeComparisonPanel review={activeReview} locale={locale} />}

            <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
              <ReviewScorePanel
                review={review}
                activeDim={activeDim}
                onDimClick={handleDimClick}
                onReviewRefresh={(next, feedback) => {
                  if (next && next.score_revision !== review.score_revision) setScoreChangedReviewId(reviewId);
                  setReview(next);
                  if (!next && feedback && userInfo) setUnavailableFeedback({ reviewId, ownerId: userInfo.user_id, feedback });
                }}
                sourceSurface={isGalleryBackHref ? 'gallery' : 'result'}
              />

              <div className="min-w-0 space-y-6">
                <div className="grid gap-5 xl:grid-cols-2">
                  <CritiqueSection
                    accent="text-sage" borderColor="border-sage" bgColor="bg-sage/5"
                    icon={<ThumbsUp size={13} />} title={t('review_advantage')}
                    body={displayAdvantage} isPro={isPro}
                  />
                  <CritiqueSection
                    accent="text-rust" borderColor="border-rust" bgColor="bg-rust/5"
                    icon={<ThumbsDown size={13} />} title={t('review_critique')}
                    body={displayCritique} isPro={isPro}
                  />
                </div>

                <CritiqueSection
                  accent="text-gold" borderColor="border-gold" bgColor="bg-gold/5"
                  icon={<Lightbulb size={13} />} title={t('review_suggestions')}
                  body={displaySuggestions} showTags showFeedback isPro={isPro}
                  highlightTop={2} highlightedId={highlightedCardId}
                />
              </div>
            </div>

            {showOwnerActions && !originalExpired && (
              <ReviewGrowthLoopPanel
                sourceReviewId={review.review_id}
                locale={locale}
                checklist={nextShootChecklist}
                actionBusy={actionBusy}
                onUploadEdited={handleUploadEditedRound}
                onUploadNew={handleUploadNewRound}
                onChecklistAction={handleChecklistAction}
                t={t}
              />
            )}
          </div>
        </section>

        <section className="mt-12 border-t border-border-subtle pt-10" aria-labelledby="review-secondary-title">
          <p className="ui-eyebrow">{hierarchyCopy.secondaryLabel}</p>
          <h2 id="review-secondary-title" className="mt-2 text-2xl font-semibold text-ink">
            {hierarchyCopy.secondaryTitle}
          </h2>

          {showOwnerActions && (
            <div className="mt-5">
              <ReviewOwnerTools
                key={`owner-${review.review_id}`}
                review={review}
                externalVersion={`${actionBusy ?? ''}:${actionFeedback}:${review.gallery_visible}`}
                actionBusy={actionBusy !== null}
                onBusyChange={setOwnerToolsBusy}
                onAddGallery={handleGalleryToggle}
                onUpdated={(patch) => setReview((previous) => previous?.review_id === review.review_id ? { ...previous, ...patch } : previous)}
              />
            </div>
          )}

          <div className="mt-6 space-y-3">
            {showOwnerActions && !originalExpired && (
              <details id="review-reference-generator" className="group ui-panel scroll-mt-32 p-0 md:scroll-mt-20">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink marker:content-none">
                  <span>{hierarchyCopy.referenceTool}</span>
                  <ChevronDown size={16} className="text-ink-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="border-t border-border-subtle p-4 sm:p-5">
                  <ReviewReferenceGenerationPanel
                    reviewId={activeReview.review_id}
                    photoId={activeReview.photo_id}
                    imageType={activeReview.image_type ?? activeReview.result.image_type ?? 'default'}
                    suggestions={visualReferenceBrief}
                    plan={plan}
                    locale={locale}
                    sourceAspect={imgNaturalSize}
                  />
                </div>
              </details>
            )}

            <details className="group ui-panel p-0">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink marker:content-none">
                <span>{hierarchyCopy.metaTool}</span>
                <ChevronDown size={16} className="text-ink-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="border-t border-border-subtle p-4 sm:p-5">
                <ReviewMetadataPanel review={review} imgNaturalSize={imgNaturalSize} />
              </div>
            </details>
          </div>

          {showOwnerActions && !originalExpired && (
            <div className="mt-3 space-y-3">
              <details
                ref={exportToolsRef}
                open={exportToolsOpen}
                className="group ui-panel p-0"
                onToggle={(event) => setExportToolsOpen(event.currentTarget.open)}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink marker:content-none">
                  <span>{hierarchyCopy.exportTool}</span>
                  <ChevronDown size={16} className="text-ink-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                {exportToolsOpen && (
                  <div className="border-t border-border-subtle p-4 sm:p-5">
                    <ReviewExportPanel key={`export-${review.review_id}`} review={review} />
                  </div>
                )}
              </details>
            </div>
          )}

          {isGalleryBackHref && (
            <GalleryReviewNeighborNav
              reviewId={review.review_id}
              locale={locale}
              token={token ?? undefined}
              search={searchParams.get('gallery_query') ?? ''}
              className="mt-6"
            />
          )}

          <p className="mt-6 border-t border-border-subtle pt-4 text-xs leading-5 text-ink-subtle">
            {t('review_ai_disclaimer')}
          </p>

          {showPersonalActions && (
            <ProPromoCard
              plan={plan === 'guest' ? 'guest' : plan === 'pro' ? 'pro' : 'free'}
              scene="review"
              title={plan === 'pro' ? undefined : reviewPromoCopy.title}
              body={plan === 'pro' ? undefined : reviewPromoCopy.body}
              fallbackRedirectUrl={`/reviews/${review.review_id}`}
              className="mt-6"
            />
          )}
        </section>
      </div>

      <ImageZoomOverlay
        zoomMounted={zoomOpen}
        zoomOpen={zoomOpen}
        photoUrl={photoUrl}
        onClose={closeZoom}
        t={t}
      />
    </div>
  );
}
