'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, X, AlertCircle, Loader, CheckCircle2 } from 'lucide-react';
import { compressImage, formatBytes, compressionRatio, CompressionResult } from '@/lib/compress';
import { extractExif, ExifData } from '@/lib/exif';
import { useI18n } from '@/lib/i18n';
import { createUploadSelectionLock } from './uploadSelectionLock';

export interface UploadPreprocessMetrics {
  exif_extract_ms: number;
  compression_ms: number;
  file_read_ms: number;
  preprocess_total_ms: number;
  compressed: boolean;
  original_size_bytes: number;
  final_size_bytes: number;
}

interface ImageUploaderProps {
  onFileSelected: (
    file: File,
    preview: string,
    exifData?: ExifData,
    preprocessMetrics?: UploadPreprocessMetrics
  ) => void;
  disabled?: boolean;
  disabledReason?: string;
  maxBytes?: number;
  recovery?: { message: string; requestId?: string; retry?: () => void };
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DEFAULT_MAX = 20 * 1024 * 1024; // 20 MB

function RequestId({ value }: { value: string }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<'copied' | 'manual'>();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  return (
    <div className="mt-2 border-t border-border-subtle pt-2 text-xs text-ink-muted">
      <code className="block select-all [overflow-wrap:anywhere]">{value}</code>
      <button type="button" className="min-h-11 font-semibold text-accent" onClick={copy}>
        {t('upload_copy_request_id')}
      </button>
      {status && <span role="status" className="ml-2">{t(status === 'copied' ? 'copy_done' : 'upload_copy_manual')}</span>}
    </div>
  );
}

export default function ImageUploader({
  onFileSelected,
  disabled = false,
  disabledReason,
  maxBytes = DEFAULT_MAX,
  recovery,
}: ImageUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<{ message: string } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<CompressionResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const processLockRef = useRef(createUploadSelectionLock());
  const { t } = useI18n();
  const maxMB = Math.round(maxBytes / 1024 / 1024);
  const message = error?.message ?? recovery?.message;

  useEffect(() => {
    if (!message) return;
    // The picker can close with the error outside the viewport, behind the fixed tabs.
    noticeRef.current?.scrollIntoView({ block: 'center' });
  }, [error, message, recovery?.requestId]);

  const validate = useCallback(
    (file: File): string | null => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return t('uploader_invalid_type');
      }
      // Validate against original size before compression
      if (file.size > maxBytes) {
        return t('uploader_too_large').replace('{max}', String(maxMB));
      }
      return null;
    },
    [maxBytes, maxMB, t]
  );

  const process = useCallback(
    async (file: File) => {
      await processLockRef.current.tryRun(async () => {
        const preprocessStartedAt = performance.now();
        const err = validate(file);
        if (err) {
          setError({ message: err });
          return;
        }
        setError(null);
        setCompressionInfo(null);
        setCompressing(true);

        try {
          // Extract EXIF from the original file before compression strips metadata
          let exifData: ExifData = {};
          const exifStartedAt = performance.now();
          try {
            exifData = await extractExif(file);
          } catch {
            // non-critical
          }
          const exifElapsedMs = Math.round(performance.now() - exifStartedAt);

          let result: CompressionResult;
          const compressionStartedAt = performance.now();
          try {
            result = await compressImage(file);
          } catch {
            // If compression fails for any reason, fall back to original file
            result = {
              file,
              originalSize: file.size,
              compressedSize: file.size,
              originalWidth: 0,
              originalHeight: 0,
              compressedWidth: 0,
              compressedHeight: 0,
              compressed: false,
            };
          }
          const compressionElapsedMs = Math.round(performance.now() - compressionStartedAt);

          setCompressionInfo(result);

          const fileReadStartedAt = performance.now();
          const preview = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => resolve(event.target?.result as string);
            reader.onerror = () => reject(reader.error ?? new Error('FILE_READ_FAILED'));
            reader.readAsDataURL(result.file);
          });
          const fileReadElapsedMs = Math.round(performance.now() - fileReadStartedAt);
          onFileSelected(result.file, preview, exifData, {
            exif_extract_ms: exifElapsedMs,
            compression_ms: compressionElapsedMs,
            file_read_ms: Math.max(0, fileReadElapsedMs),
            preprocess_total_ms: Math.round(performance.now() - preprocessStartedAt),
            compressed: result.compressed,
            original_size_bytes: result.originalSize,
            final_size_bytes: result.compressedSize,
          });
        } finally {
          setCompressing(false);
        }
      });
    },
    [validate, onFileSelected]
  );

  const isInteractionLocked = useCallback(
    () => disabled || processLockRef.current.isLocked(),
    [disabled]
  );

  const handleProcess = useCallback(
    (file: File | undefined | null) => {
      if (!file || isInteractionLocked()) return;
      void process(file).catch(() => setError({ message: t('uploader_read_failed') }));
    },
    [isInteractionLocked, process, t]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleProcess(e.dataTransfer.files[0]);
    },
    [handleProcess]
  );

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleProcess(e.target.files?.[0]);
      // Reset input so same file can be re-selected
      e.target.value = '';
    },
    [handleProcess]
  );

  const ratio = compressionInfo
    ? compressionRatio(compressionInfo.originalSize, compressionInfo.compressedSize)
    : 0;
  const isUploaderDisabled = disabled || compressing;
  const uploaderHintId = 'image-uploader-state';

  const openFileDialog = useCallback(() => {
    if (!isInteractionLocked()) inputRef.current?.click();
  }, [isInteractionLocked]);

  const onUploaderKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openFileDialog();
    },
    [openFileDialog]
  );

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={ALLOWED_TYPES.join(',')}
      className="hidden"
      onChange={onInputChange}
      onClick={(event) => event.stopPropagation()}
      disabled={isUploaderDisabled}
      aria-label={t('uploader_file_label')}
    />
  );
  const notice = message && (
    <div ref={noticeRef} className="scroll-my-20 space-y-3">
      <div className="rounded-control border border-rust/25 bg-rust/5 px-3 py-2 text-sm text-rust">
        <div role="alert" className="flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{message}</span>
          {error && (
            <button
              type="button"
              aria-label={t('quota_modal_close')}
              onClick={() => setError(null)}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded text-rust"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        {!error && recovery?.requestId && <RequestId key={recovery.requestId} value={recovery.requestId} />}
      </div>
      {recovery && (
        <div className="flex flex-wrap gap-2">
          {!error && recovery.retry && (
            <button type="button" disabled={isUploaderDisabled} onClick={recovery.retry} className="ui-action-primary min-h-12 flex-auto px-4 text-sm">
              {t('btn_reupload')}
            </button>
          )}
          <button type="button" disabled={isUploaderDisabled} onClick={openFileDialog} className="ui-action-secondary min-h-12 flex-auto px-4 text-sm">
            {compressing ? t('uploader_compressing') : t('btn_change_photo')}
          </button>
        </div>
      )}
    </div>
  );

  if (recovery) {
    return (
      <div onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
        {input}
        {notice}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notice}
      <div
        onDragOver={(e) => { e.preventDefault(); if (!isInteractionLocked()) setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={openFileDialog}
        onKeyDown={onUploaderKeyDown}
        role="button"
        aria-label={t('uploader_file_label')}
        tabIndex={isUploaderDisabled ? -1 : 0}
        aria-disabled={isUploaderDisabled}
        aria-busy={compressing}
        aria-describedby={disabledReason || compressing ? uploaderHintId : undefined}
        className={`
          group relative cursor-pointer border-2 border-dashed rounded-card
          flex flex-col items-center justify-center gap-4
          min-h-64 sm:min-h-80 transition-all duration-200
          ${dragOver ? 'drop-zone-active' : 'border-border hover:border-gold hover:bg-gold/5'}
          ${isUploaderDisabled ? 'opacity-60 cursor-not-allowed' : 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold/70'}
        `}
      >
        {input}

        <div className="flex flex-col items-center gap-3 px-8 py-10 text-center">
          {compressing ? (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-raised">
                <Loader size={24} className="text-gold animate-spin" style={{ animationDuration: '1.5s' }} aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm text-ink-muted">{t('uploader_compressing')}</p>
                <p className="text-xs text-ink-subtle mt-1">{t('uploader_compressing_wait')}</p>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-action text-action-ink transition-transform duration-200 group-hover:-translate-y-1">
                <Camera size={26} aria-hidden="true" />
              </div>
              <div>
                <p className="text-base font-semibold text-ink">
                  {dragOver ? t('uploader_drop_hint') : (
                    <>
                      <span className="[@media(pointer:coarse)]:hidden">{t('uploader_idle_hint')}</span>
                      <span className="hidden [@media(pointer:coarse)]:inline">{t('uploader_touch_hint')}</span>
                    </>
                  )}
                </p>
                <p className="text-xs text-ink-subtle mt-1">
                  {t('uploader_format_hint').replace('{max}', String(maxMB))}
                </p>
              </div>
            </>
          )}
          {(disabledReason || compressing) && (
            <p id={uploaderHintId} className="max-w-sm text-xs leading-5 text-ink-subtle">
              {disabledReason ?? t('uploader_compressing_wait')}
            </p>
          )}
        </div>
      </div>

      {/* Compression result badge */}
      {compressionInfo && !compressing && (
        <div className="flex items-center gap-2 text-xs font-mono px-3 py-2 rounded border border-border bg-raised">
          <CheckCircle2 size={13} className="text-sage shrink-0" aria-hidden="true" />
          {compressionInfo.compressed ? (
            <span className="text-ink-muted">
              {t('uploader_compressed')}&nbsp;
              <span className="text-ink">{formatBytes(compressionInfo.originalSize)}</span>
              &nbsp;→&nbsp;
              <span className="text-sage">{formatBytes(compressionInfo.compressedSize)}</span>
              &nbsp;
              <span className="text-gold">（{t('uploader_saved').replace('{ratio}', String(ratio))}）</span>
              {compressionInfo.compressedWidth > 0 && (
                <span className="text-ink-subtle ml-1">
                  · {compressionInfo.compressedWidth}×{compressionInfo.compressedHeight}
                </span>
              )}
            </span>
          ) : (
            <span className="text-ink-muted">
              {t('uploader_no_compress')}&nbsp;
              <span className="text-ink">{formatBytes(compressionInfo.originalSize)}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
