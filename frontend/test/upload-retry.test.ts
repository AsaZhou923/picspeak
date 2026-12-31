import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, deferred } from './helpers/component-harness.ts';
import { createAuthOwnerState } from './helpers/auth-owner-state.ts';
import { isApiErrorLike, localizedErrorMessage } from '../src/lib/error-utils.ts';
import type { useUploadFlow } from '../src/features/workspace/hooks/useUploadFlow.ts';

class ApiException extends Error {
  status: number;
  code: string;
  requestId = 'req_test';
  constructor(status: number, code: string) {
    super('internal detail');
    this.name = 'ApiException';
    this.status = status;
    this.code = code;
  }
}

const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' });
const photo = { photo_id: 'photo', status: 'READY' };
const exif = { ISO: 200 };
function setup(putObjectStorage: () => Promise<void>, overrides: Record<string, unknown> = {}, useAuth?: () => unknown) {
  const owner = createAuthOwnerState('owner');
  const events: string[] = [];
  const puts: Array<[string, File]> = [];
  const confirms: unknown[][] = [];
  let issued = 0;
  const app = componentHarness(new URL('../src/features/workspace/hooks/useUploadFlow.ts', import.meta.url), {
    '@/lib/auth-context': { useAuth: useAuth ?? owner.read },
    '@/lib/i18n': { useI18n: () => ({ t: (key: string) => key, locale: 'en' }) },
    '@/lib/types': { ApiException },
    '@/lib/api': {
      createPresign: async () => ({ put_url: 'put' + ++issued, upload_id: 'upload' + issued }),
      putObjectStorage: async (url: string, data: File) => { puts.push([url, data]); await putObjectStorage(); },
      confirmPhoto: async (...args: unknown[]) => { confirms.push(args); return photo; },
      ...overrides,
    },
    '@/lib/client-error-reporter': { reportClientError() {} },
    '@/lib/product-analytics': { trackProductEvent(event: string) { events.push(event); } },
    '@/lib/photo-preview-cache': { cacheUploadedPhotoPreview() {} },
    '@/lib/error-utils': { isApiErrorLike, localizedErrorMessage, formatSupportMessage: (_t: unknown, message: string) => message },
    './uploadFlowSupport': {
      collectUploadMetrics: async () => ({ imgWidth: 1200, imgHeight: 800 }),
      extractClientMeta: (_file: File, meta: unknown) => meta,
    },
  });
  const read = () => app.render({ fetchUsage() {} }, 'useUploadFlow') as unknown as ReturnType<typeof useUploadFlow>;
  return { read, owner, puts, confirms, events, unmount: app.unmount };
}

test('network retry uses the same file and EXIF, one new URL and one confirmation even on a double tap', async () => {
  let offline = true;
  const app = setup(async () => { if (offline) throw new ApiException(0, 'NETWORK_ERROR'); });
  await app.read().handleFileSelected(file, 'preview', exif);
  const failed = app.read();
  assert.equal(failed.stage, 'error');
  assert.equal(failed.preview, 'preview');
  assert.equal(failed.requestId, 'req_test');
  offline = false;
  app.owner.refreshToken();
  const retry = app.read().retryUpload!;
  await Promise.all([retry(), retry()]);
  assert.deepEqual(app.puts.map(([url]) => url), ['put1', 'put2']);
  assert.ok(app.puts.every(([, selected]) => selected === file));
  assert.equal(app.confirms.length, 1);
  assert.equal(app.confirms[0][0], 'upload2');
  assert.equal(app.confirms[0][1], exif);
  assert.equal(app.confirms[0][3], app.owner.token);
  assert.deepEqual(app.events, ['image_selected', 'upload_succeeded']);
  const ready = app.read();
  assert.equal(ready.stage, 'ready');
  assert.equal(ready.requestId, undefined);
  assert.equal(ready.retryUpload, undefined);
  app.unmount();
});

test('selecting before sign-in finishes waits for discovery and cannot strand an upload after a failed exchange', async () => {
  for (const result of ['signed-in', 'logout', 'unavailable']) {
    let current = true;
    const app = setup(async () => {}, {}, () => ({
      userInfo: null,
      captureAuthOwner: (_id: null, options: { allowInitialSignIn?: boolean }) => () => options?.allowInitialSignIn && current,
      ensureToken: async () => {
        if (result === 'signed-in') return 'signed-in-token';
        if (result === 'logout') {
          current = false;
          throw new Error('session expired');
        }
        throw Object.assign(new Error('internal detail'), { name: 'ApiException', code: 'AUTH_UNAVAILABLE', status: 503 });
      },
    }));
    await app.read().handleFileSelected(file, 'preview');
    const state = app.read();
    assert.equal(state.stage, result === 'signed-in' ? 'ready' : 'error');
    if (result === 'signed-in') assert.equal(app.confirms[0][3], 'signed-in-token');
    else {
      assert.equal(state.errMessage, 'err_auth_unavailable_body');
      assert.equal(app.puts.length, 0);
      assert.equal(Boolean(state.retryUpload), result === 'unavailable');
      if (result === 'logout') assert.equal(state.preview, null);
    }
    app.unmount();
  }
});

test('invalid images show a local file error without leaking details or offering a futile retry', async () => {
  const app = setup(async () => {}, {
    confirmPhoto: async () => { throw new ApiException(400, 'UPLOAD_IMAGE_INVALID'); },
  });
  await app.read().handleFileSelected(file, 'broken');
  const failed = app.read();
  assert.equal(failed.errMessage, 'err_upload_invalid_image');
  assert.equal(failed.preview, null);
  assert.equal(failed.retryUpload, undefined);
  assert.equal(failed.requestId, 'req_test');
  app.unmount();
});

test('reset and account changes invalidate retry callbacks and late PUT completions', async () => {
  const offline = async () => { throw new ApiException(0, 'NETWORK_ERROR'); };
  for (const reset of [true, false]) {
    const app = setup(offline);
    await app.read().handleFileSelected(file, 'old');
    const retry = app.read().retryUpload!;
    if (reset) app.read().handleReset();
    else { app.owner.changeOwner('another'); app.owner.changeOwner('owner'); }
    await retry();
    assert.equal(app.puts.length, 1);
    app.unmount();
  }
  const pending = deferred<void>();
  const started = deferred<void>();
  const app = setup(() => { started.resolve(); return pending.promise; });
  const old = app.read().handleFileSelected(file, 'old');
  await started.promise;
  app.read().handleReset();
  pending.resolve();
  await old;
  assert.equal(app.confirms.length, 0);
  assert.equal(app.read().stage, 'idle');
  app.unmount();
});
