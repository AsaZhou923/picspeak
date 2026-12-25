import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, settle } from './helpers/component-harness.ts';
import { enTranslations } from '../src/lib/i18n-en.ts';

class ApiException extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) { super(code); this.status = status; this.code = code; }
}

const t = (key: keyof typeof enTranslations) => enTranslations[key] ?? key;
const component = (name: string) => new URL(`../src/features/reviews/components/${name}.tsx`, import.meta.url);
const review = { review_id: 'rev_a', photo_url: null, score_revision: 'a'.repeat(64), result: {} };
const saved = { feedback_id: 'sfb_a', verdict: 'too_low', state: 'active', feedback_version: 1 };
const unavailable = { eligible: false, reason: 'PHOTO_ORIGINAL_EXPIRED', my_feedback: saved };

async function mountPanel(api: Record<string, () => Promise<unknown>>) {
  const refreshes: unknown[][] = [];
  const calls: string[] = [];
  const record = (name: string) => async () => { calls.push(name); return api[name]?.(); };
  const harness = componentHarness(component('ScoreFeedbackPanel'), {
    '@clerk/nextjs': { SignInButton: 'span' },
    '@/lib/auth-context': { useAuth: () => ({ token: 'token', userInfo: { user_id: 'owner', plan: 'free' }, isLoading: false }) },
    '@/lib/i18n': { useI18n: () => ({ locale: 'en', t }) },
    '@/lib/demo-review': { isDemoReviewId: () => false },
    '@/lib/types': { ApiException },
    '@/lib/api': {
      ...Object.fromEntries(['getScoreFeedback', 'getReview', 'putScoreFeedback', 'deleteScoreFeedback', 'getScoreFeedbackRecord'].map((name) => [name, record(name)])),
      isAbortError: () => false,
    },
    '@/lib/score-feedback': { withdrawScoreFeedback: async () => {} },
  });
  const props = { review, sourceSurface: 'result', onReviewRefresh: (...args: unknown[]) => refreshes.push(args) };
  const render = () => harness.render(props, 'ScoreFeedbackPanel');
  render(); await settle(); render();
  const button = (label: string) => harness.nodes((node) => node.type === 'button' && node.props.children === label)[0];
  return { harness, refreshes, calls, render, button };
}

test('a feedback 404 keeps the critique when the critique itself is still readable', async () => {
  for (const status of [403, 404]) {
    const panel = await mountPanel({
      getScoreFeedback: async () => { throw new ApiException(status, 'REVIEW_NOT_FOUND'); },
      getReview: async () => review,
    });
    assert.deepEqual(panel.calls, ['getScoreFeedback', 'getReview']);
    assert.deepEqual(panel.refreshes, [[review]]);
    assert.ok(panel.harness.text().includes(t('score_feedback_unavailable')));
    assert.equal(panel.button(t('score_feedback_accurate')).props.disabled, true);
    panel.harness.unmount();
  }
});

test('the critique is hidden only after the critique endpoint also denies access', async () => {
  for (const status of [403, 404]) {
    const panel = await mountPanel({
      getScoreFeedback: async () => { throw new ApiException(404, 'REVIEW_NOT_FOUND'); },
      getReview: async () => { throw new ApiException(status, 'REVIEW_NOT_FOUND'); },
    });
    assert.deepEqual(panel.refreshes, [[null, null]]);
    panel.harness.unmount();
  }
});

test('a failed critique recheck leaves the visible critique in place', async () => {
  const panel = await mountPanel({
    getScoreFeedback: async () => { throw new ApiException(404, 'REVIEW_NOT_FOUND'); },
    getReview: async () => { throw new Error('offline'); },
  });
  assert.deepEqual(panel.refreshes, []);
  assert.ok(panel.harness.text().includes(t('score_feedback_unavailable')));
  panel.harness.unmount();
});

test('an expired original disables editing but keeps an existing answer withdrawable', async () => {
  const panel = await mountPanel({ getScoreFeedback: async () => unavailable });
  assert.deepEqual(panel.calls, ['getScoreFeedback']);
  assert.equal(panel.button(t('score_feedback_modify')).props.disabled, true);
  assert.equal(panel.button(t('score_feedback_withdraw')).props.disabled, false);
  panel.harness.unmount();
});

test('an original purged before saving disables the choices without reloading the critique', async () => {
  const panel = await mountPanel({
    getScoreFeedback: async () => ({ eligible: true, my_feedback: null }),
    putScoreFeedback: async () => { throw new ApiException(410, 'PHOTO_ORIGINAL_EXPIRED'); },
  });
  panel.button(t('score_feedback_accurate')).props.onClick();
  await settle(); panel.render();
  assert.deepEqual(panel.calls, ['getScoreFeedback', 'putScoreFeedback']);
  assert.deepEqual(panel.refreshes, []);
  assert.equal(panel.button(t('score_feedback_accurate')).props.disabled, true);
  assert.ok(panel.harness.text().includes(t('score_feedback_unavailable')));
  panel.harness.unmount();
});

test('the photo panel explains an expired original and keeps the generic state otherwise', () => {
  const harness = componentHarness(component('ReviewScorePanel'), {
    'lucide-react': { ChevronRight: 'svg', TrendingDown: 'svg', ZoomIn: 'svg' },
    '@/lib/i18n': { useI18n: () => ({ locale: 'en', t }) },
    '@/lib/locale': {}, '@/lib/review-growth': {}, './ScoreFeedbackPanel': {}, '@/lib/review-page-copy': {},
  });
  const props = { photoError: false, onImgLoad() {}, onPhotoError() {}, onZoomOpen() {} };
  const show = (values: object) => { harness.render({ ...props, ...values }, 'ReviewPhotoPanel'); return harness.text(); };
  assert.ok(show({ photoUrl: null, originalExpired: true }).includes(t('err_photo_original_expired_body')));
  assert.ok(show({ photoUrl: null, originalExpired: false }).includes(t('review_no_image')));
  // A preview still cached in this browser remains visible.
  assert.ok(show({ photoUrl: 'blob:local', originalExpired: true }).includes('blob:local'));
  harness.unmount();
});
