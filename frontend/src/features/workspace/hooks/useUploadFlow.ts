import { useCallback, useEffect, useRef, useState } from 'react';
import { createPresign, putObjectStorage, confirmPhoto } from '@/lib/api';
import { reportClientError } from '@/lib/client-error-reporter';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import type { PhotoCreateResponse } from '@/lib/types';
import type { UploadPreprocessMetrics } from '@/components/upload/ImageUploader';
import type { ExifData } from '@/lib/exif';
import { formatSupportMessage, isApiErrorLike, localizedErrorMessage } from '@/lib/error-utils';
import { cacheUploadedPhotoPreview } from '@/lib/photo-preview-cache';
import { trackProductEvent } from '@/lib/product-analytics';
import {
  cachePhoto,
  collectUploadMetrics,
  extractClientMeta,
  getCachedPhoto,
} from './uploadFlowSupport';

export type Stage = 'idle' | 'uploading' | 'confirming' | 'ready' | 'rejected' | 'reviewing' | 'error';

type Selection = {
  file: File;
  preview: string;
  exif: ExifData;
  preprocessMetrics?: UploadPreprocessMetrics;
  isOwnerCurrent: () => boolean;
};

function canRetryUpload(error: unknown) {
  if (!isApiErrorLike(error)) return error instanceof TypeError;
  return error.status === 0 || error.status === 408 || error.status === 429 || (error.status ?? 0) >= 500 ||
    error.code === 'UPLOAD_FAILED' || error.code === 'UPLOAD_NOT_FOUND';
}

export function useUploadFlow({ fetchUsage }: { fetchUsage: () => void }) {
  const { token, ensureToken, userInfo, captureAuthOwner } = useAuth();
  const { t, locale } = useI18n();

  const [selection, setSelection] = useState<Selection | null>(null);
  const [requestId, setRequestId] = useState<string>();
  const [retryable, setRetryable] = useState(false);
  const active = useRef<Selection | null>(null);
  const retry = useRef<Selection | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [stage, setStage] = useState<Stage>('idle');
  const [photo, setPhoto] = useState<PhotoCreateResponse | null>(null);
  const [errMessage, setErrMessage] = useState('');

  const upload = useCallback(
    async (input: Selection) => {
      if (active.current || !input.isOwnerCurrent()) return;
      active.current = input;
      retry.current = null;
      const current = () => active.current === input && input.isOwnerCurrent();
      const { file, exif, preprocessMetrics } = input;
      setSelection(input);
      setPhoto(null);
      setRetryable(false);
      setRequestId(undefined);
      setStage('uploading');
      setUploadProgress(0);
      setErrMessage('');

      try {
        const { imgWidth, imgHeight, checksumSha256, uploadMetrics } = await collectUploadMetrics(file, preprocessMetrics);
        if (!current()) return;
        const tok = await ensureToken();
        if (!current()) return;

        if (checksumSha256) {
          const cachedPhoto = getCachedPhoto(checksumSha256);
          if (cachedPhoto) {
            void cacheUploadedPhotoPreview(cachedPhoto.photo_id, file);
            setPhoto(cachedPhoto);
            if (cachedPhoto.status === 'READY') {
              setStage('ready');
              void trackProductEvent('upload_succeeded', {
                token: tok ?? undefined,
                pagePath: '/workspace',
                locale,
                metadata: { cached_photo: true, photo_id: cachedPhoto.photo_id },
              });
              fetchUsage();
            } else if (cachedPhoto.status === 'REJECTED') {
              setStage('rejected');
              setErrMessage(t('photo_rejected_msg'));
            } else {
              setStage('error');
              setErrMessage(t('status_photo_error') + cachedPhoto.status);
            }
            return;
          }
        }

        const presign = await createPresign(
          {
            filename: file.name,
            content_type: file.type,
            size_bytes: file.size,
            ...(checksumSha256 ? { sha256: checksumSha256 } : {}),
          },
          tok
        );

        if (!current()) return;
        await putObjectStorage(presign.put_url, file, presign.headers, (pct) => {
          if (current()) setUploadProgress(pct);
        });
        if (!current()) return;

        setStage('confirming');
        const photoData = await confirmPhoto(
          presign.upload_id,
          exif as Record<string, unknown>,
          extractClientMeta(file, {
            width: imgWidth,
            height: imgHeight,
            original_size: preprocessMetrics?.original_size_bytes,
            upload_metrics: uploadMetrics,
          }),
          tok
        );

        if (!current()) return;
        setPhoto(photoData);
        if (checksumSha256) cachePhoto(checksumSha256, photoData);
        void cacheUploadedPhotoPreview(photoData.photo_id, file);

        if (photoData.status === 'READY') {
          setStage('ready');
          void trackProductEvent('upload_succeeded', {
            token: tok ?? undefined,
            pagePath: '/workspace',
            locale,
            metadata: { cached_photo: false, photo_id: photoData.photo_id },
          });
          fetchUsage();
        } else if (photoData.status === 'REJECTED') {
          setStage('rejected');
          setErrMessage(t('photo_rejected_msg'));
        } else {
          setStage('error');
          setErrMessage(t('status_photo_error') + photoData.status);
        }
      } catch (err) {
        if (!current()) return;
        setStage('error');
        const apiError = isApiErrorLike(err) ? err : undefined;
        const limited = apiError?.status === 429;
        const exhausted = apiError?.status === 402 || apiError?.code === 'QUOTA_EXCEEDED';
        if (!limited && !exhausted) reportClientError(err, { source: 'upload', sampleRate: 1 });
        const fallback = limited ? t('err_rate_limit') : exhausted ? t('err_quota') : t('err_upload');
        setErrMessage(formatSupportMessage(t, localizedErrorMessage(t, apiError, fallback)));
        setRequestId(apiError?.requestId ?? apiError?.request_id);
        if (canRetryUpload(err)) {
          retry.current = input;
          setRetryable(true);
        }
        if (apiError?.code === 'UPLOAD_IMAGE_INVALID' || apiError?.code === 'UPLOAD_CONTENT_MISMATCH') setSelection(null);
      } finally {
        if (active.current === input) {
          active.current = null;
          // A failed initial sign-in can invalidate the session without ever
          // exposing an owner change to the workspace's reset effect.
          if (!input.isOwnerCurrent()) {
            setSelection(null);
            setStage('error');
            setErrMessage(t('err_auth_unavailable_body'));
          }
        }
      }
    },
    [ensureToken, fetchUsage, locale, t]
  );

  // Include the time spent preprocessing the photo in the identity check.
  const isOwnerCurrent = captureAuthOwner(userInfo?.user_id ?? null, { allowInitialSignIn: true });
  const handleFileSelected = useCallback(
    (file: File, preview: string, exif: ExifData = {}, preprocessMetrics?: UploadPreprocessMetrics) => {
      if (!isOwnerCurrent() || active.current) return;
      void trackProductEvent('image_selected', {
        token: token ?? undefined,
        pagePath: '/workspace',
        locale,
        metadata: { file_size_bytes: file.size, mime: file.type || 'application/octet-stream' },
      });
      return upload({ file, preview, exif, preprocessMetrics, isOwnerCurrent });
    },
    [isOwnerCurrent, token, locale, upload]
  );

  const retryUpload = useCallback(() => {
    if (retry.current) return upload(retry.current);
  }, [upload]);

  useEffect(() => () => {
    active.current = null;
    retry.current = null;
  }, []);

  const handleReset = useCallback(() => {
    active.current = null;
    retry.current = null;
    setSelection(null);
    setRequestId(undefined);
    setRetryable(false);
    setPhoto(null);
    setStage('idle');
    setErrMessage('');
    setUploadProgress(0);
  }, []);

  return {
    selectedFile: selection?.file ?? null,
    preview: selection?.preview ?? null,
    exifData: selection?.exif ?? {},
    requestId,
    retryUpload: retryable ? retryUpload : undefined,
    uploadProgress,
    stage,
    setStage,
    photo,
    errMessage,
    setErrMessage,
    handleFileSelected,
    handleReset,
  };
}
