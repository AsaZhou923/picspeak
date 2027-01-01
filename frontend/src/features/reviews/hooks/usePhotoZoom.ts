import { useCallback, useEffect, useState } from 'react';

/** Use one same-URL history entry for the preview. Never store the photo URL or share token. */
export function usePhotoZoom({ reviewId, available }: { reviewId?: string; available: boolean }) {
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (!reviewId || !available) {
      setZoomOpen(false);
      return;
    }
    const restoreZoom = () => setZoomOpen(window.history.state?.picspeakZoom === reviewId);
    restoreZoom();
    window.addEventListener('popstate', restoreZoom);
    return () => window.removeEventListener('popstate', restoreZoom);
  }, [available, reviewId]);

  const openZoom = useCallback(() => {
    if (!reviewId || !available) return;
    if (window.history.state?.picspeakZoom !== reviewId) {
      window.history.pushState({ picspeakZoom: reviewId }, '');
    }
    setZoomOpen(true);
  }, [available, reviewId]);

  const closeZoom = useCallback(() => {
    setZoomOpen(false);
    if (reviewId && window.history.state?.picspeakZoom === reviewId) window.history.back();
  }, [reviewId]);

  return { zoomOpen, openZoom, closeZoom };
}
