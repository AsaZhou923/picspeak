import Link from 'next/link';
import { Download, Heart, History, Images, Loader2, Printer, Share2, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { SignInButton } from '@clerk/nextjs';
import { ReviewGetResponse } from '@/lib/types';
import { type Translator } from '@/lib/i18n';
import { getGalleryState, getGalleryStateCopy } from '@/features/reviews/reviewVisibility';

interface ReviewActionBarProps {
  review: ReviewGetResponse;
  showOwnerActions: boolean;
  showGuestHistoryLink: boolean;
  locale: string;
  actionBusy: string | null;
  favoriteCopy: { add: string; remove: string };
  exportLabel?: string;
  shareLabel: string;
  onGalleryToggle: () => void;
  onFavoriteToggle: () => void;
  onShareLink: () => void;
  onExportSummary: () => void;
  onDeleteReview?: () => void;
  t: Translator;
}

function getGuestFavoriteCopy(locale: string) {
  if (locale === 'zh') return {
    signIn: '登录后收藏',
    hint: '访客不保留历史和收藏。登录或注册后会回到这篇点评，再点一次即可收藏。',
  };
  if (locale === 'ja') return {
    signIn: 'ログインしてお気に入りに追加',
    hint: 'ゲストの履歴とお気に入りは保存されません。ログインまたは登録するとこの講評に戻り、お気に入りに追加できます。',
  };
  return {
    signIn: 'Sign in to favorite',
    hint: 'Guest sessions do not keep history or favorites. Sign in or sign up to return to this critique, then add it to your favorites.',
  };
}

export const ReviewActionBar = memo(function ReviewActionBar({
  review,
  showOwnerActions,
  showGuestHistoryLink,
  locale,
  actionBusy,
  favoriteCopy,
  exportLabel,
  shareLabel,
  onGalleryToggle,
  onFavoriteToggle,
  onShareLink,
  onExportSummary,
  onDeleteReview,
  t,
}: ReviewActionBarProps) {
  const galleryState = getGalleryState(review);
  const originalExpired = review.photo_url === null;
  const galleryCopy = getGalleryStateCopy(locale);
  const guestFavoriteCopy = getGuestFavoriteCopy(locale);
  const returnPath = `/reviews/${review.review_id}`;
  return (
    <div id="review-actions" className="scroll-mt-28 space-y-3">
      {showOwnerActions && (
        <>
          {(!originalExpired || galleryState !== 'not_added') && (
            <div className="flex flex-wrap items-center gap-3">
              {showGuestHistoryLink ? (
                <SignInButton mode="modal" fallbackRedirectUrl={returnPath} signUpFallbackRedirectUrl={returnPath}>
                  <button type="button" className="ui-action-primary px-4 py-2.5 text-sm">
                    <Images size={17} aria-hidden="true" />{galleryCopy.signIn}
                  </button>
                </SignInButton>
              ) : (
              <button
                type="button"
                onClick={onGalleryToggle}
                disabled={actionBusy !== null}
                className={`${galleryState === 'not_added' ? 'ui-action-primary' : 'ui-action-secondary'} px-4 py-2.5 text-sm disabled:opacity-60`}
              >
                {actionBusy === 'gallery' ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Images size={17} aria-hidden="true" />}
                {actionBusy === 'gallery'
                  ? (galleryState === 'not_added' ? galleryCopy.adding : galleryCopy.removing)
                  : galleryState === 'not_added' ? galleryCopy.add : galleryState === 'public' ? galleryCopy.remove : galleryCopy.withdraw}
              </button>
              )}
              <span className={`text-sm ${galleryState === 'public' ? 'text-sage' : galleryState === 'rejected' ? 'text-rust' : 'text-ink-muted'}`}>
                {galleryCopy.labels[galleryState]}
              </span>
            </div>
          )}
          {galleryState === 'rejected' && review.gallery_rejected_reason && (
            <p className="text-sm text-rust">{review.gallery_rejected_reason}</p>
          )}
          <div className="flex flex-wrap gap-2">
          {!showGuestHistoryLink && (
            <Link
              href="/account/reviews"
              className="ui-action-secondary px-3.5 py-2 text-sm"
            >
              <History size={15} aria-hidden="true" />
              {t('review_btn_history_all')}
            </Link>
          )}
          {showGuestHistoryLink ? (
            <SignInButton mode="modal" fallbackRedirectUrl={returnPath} signUpFallbackRedirectUrl={returnPath}>
              <button
                type="button"
                disabled={actionBusy !== null}
                aria-describedby="review-guest-favorite-hint"
                className="ui-action-secondary px-3.5 py-2 text-sm disabled:opacity-60"
              >
                <Heart size={15} aria-hidden="true" />
                {guestFavoriteCopy.signIn}
              </button>
            </SignInButton>
          ) : (
          <button
            type="button"
            onClick={onFavoriteToggle}
            disabled={actionBusy !== null}
            aria-pressed={Boolean(review.favorite)}
            className={`ui-action-secondary px-3.5 py-2 text-sm disabled:opacity-60 ${
              review.favorite
                ? 'border-rust/35 bg-rust/10 text-rust hover:bg-rust/15'
                : 'border-border text-ink-muted hover:border-rust/35 hover:text-rust'
            }`}
          >
            <Heart size={15} aria-hidden="true" className={review.favorite ? 'fill-current' : ''} />
            {review.favorite ? favoriteCopy.remove : favoriteCopy.add}
          </button>
          )}
          {originalExpired ? (
            <Link href={`${returnPath}/print`} className="ui-action-secondary px-3.5 py-2 text-sm">
              <Printer size={15} aria-hidden="true" />
              {exportLabel}
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={onShareLink}
                disabled={actionBusy !== null}
                className="ui-action-secondary px-3.5 py-2 text-sm disabled:opacity-60"
              >
                <Share2 size={15} aria-hidden="true" />
                {shareLabel}
              </button>
              <button
                type="button"
                onClick={onExportSummary}
                disabled={actionBusy !== null}
                className="ui-action-secondary px-3.5 py-2 text-sm disabled:opacity-60"
              >
                <Download size={15} aria-hidden="true" />
                {exportLabel ?? t('review_export_summary')}
              </button>
            </>
          )}
          {onDeleteReview && (
            <button
              type="button"
              onClick={onDeleteReview}
              disabled={actionBusy !== null}
              aria-busy={actionBusy === 'delete'}
              className="ui-action-secondary border-rust/35 px-3.5 py-2 text-sm text-rust hover:border-rust hover:bg-rust/10 disabled:opacity-60"
            >
              <Trash2 size={15} aria-hidden="true" />
              {t('delete_review_action')}
            </button>
          )}
          </div>
          {showGuestHistoryLink && (
            <p id="review-guest-favorite-hint" className="text-sm leading-6 text-ink-muted">{guestFavoriteCopy.hint}</p>
          )}
        </>
      )}
    </div>
  );
});
