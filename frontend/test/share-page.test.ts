import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { componentHarness, settle } from './helpers/component-harness.ts';

test('shared review 404 uses revoked-link copy instead of generic retry support text', async () => {
  const source = await readFile('src/app/(app)/share/[shareToken]/page.tsx', 'utf8');

  assert.match(source, /err instanceof ApiException && err\.status === 404/);
  assert.match(source, /分享链接已失效/);
  assert.match(source, /已过期或已被所有者撤销/);
  assert.match(source, /This share link is no longer available/);
  assert.match(source, /expired or was revoked by the owner/);
  assert.match(source, /共有リンクは無効です/);
  assert.match(source, /所有者によって取り消されました/);
  assert.match(source, /formatUserFacingError\(t, err, t\('review_err_fetch'\)\)/);
  assert.match(source, /href="\/workspace"/);
});

class ApiException extends Error {
  status: number;
  constructor(status: number) { super('api'); this.status = status; }
}

function sharePage(getPublicReview: () => Promise<unknown>) {
  let translate = (key: string) => key;
  const history = {
    state: null as unknown,
    pushState(value: unknown) { this.state = value; },
    back() { this.state = null; },
  };
  const zoom = componentHarness(new URL('../src/features/reviews/hooks/usePhotoZoom.ts', import.meta.url), {}, {
    window: { history, addEventListener() {}, removeEventListener() {} },
  });
  const app = componentHarness(new URL('../src/app/(app)/share/[shareToken]/page.tsx', import.meta.url), {
    'next/navigation': { useParams: () => ({ shareToken: 'token' }) },
    'next/link': { default: 'Link' }, 'lucide-react': {},
    '@/lib/api': { getPublicReview }, '@/lib/types': { ApiException },
    '@/components/ui/LoadingSpinner': { SkeletonBlock: 'SkeletonBlock' },
    '@/features/reviews/components/ImageZoomOverlay': { ImageZoomOverlay: 'ImageZoomOverlay' },
    '@/features/reviews/hooks/usePhotoZoom': { usePhotoZoom: (props: object) => zoom.render(props, 'usePhotoZoom') },
    '@/lib/i18n': { useI18n: () => ({ locale: 'en', t: translate }) },
    '@/lib/error-utils': { formatUserFacingError: () => 'localized-error' },
    '@/lib/product-analytics': { markProductAttributionSource() {} },
  });
  return { ...app, unmount() { app.unmount(); zoom.unmount(); }, refetch() { translate = (key: string) => key; app.render(); } };
}
const shared = {
  review_id: 'rev_shared',
  photo_url: 'https://example.test/portrait.jpg',
  result: { final_score: 7, advantage: 'a', critique: 'b', suggestions: 'c' },
};

test('shared photo keeps its full frame and opens and closes the zoom overlay', async () => {
  const app = sharePage(async () => shared);
  app.render(); await settle(); app.render();
  const image = app.nodes(node => node.type === 'img')[0];
  assert.match(image.props.className, /object-contain/);
  assert.match(image.props.className, /h-auto/);
  assert.match(image.props.className, /w-auto/);
  assert.doesNotMatch(app.text(), /object-cover|aspect-\[/);
  const overlay = () => app.nodes(node => node.type === 'ImageZoomOverlay')[0].props;
  assert.equal(overlay().zoomMounted, false);
  app.nodes(node => node.type === 'button')[0].props.onClick(); app.render();
  assert.equal(overlay().zoomOpen, true);
  assert.equal(overlay().photoUrl, shared.photo_url);
  overlay().onClose(); app.render();
  assert.equal(overlay().zoomMounted, false);
  app.unmount();
});

test('an unavailable shared photo closes zoom and leaves no way to open it', async () => {
  const app = sharePage(async () => shared);
  app.render(); await settle(); app.render();
  app.nodes(node => node.type === 'button')[0].props.onClick(); app.render();
  app.nodes(node => node.type === 'img')[0].props.onError(); app.render();
  assert.equal(app.nodes(node => node.type === 'button' || node.type === 'img').length, 0);
  const overlay = app.nodes(node => node.type === 'ImageZoomOverlay')[0].props;
  assert.equal(overlay.zoomOpen, false);
  assert.equal(overlay.photoUrl, null);
  assert.match(app.text(), /review_no_image/);
  app.unmount();
});

test('a revoked link hides the photo, critique and open zoom', async () => {
  let revoked = false;
  const app = sharePage(async () => { if (revoked) throw new ApiException(404); return shared; });
  app.render(); await settle(); app.render();
  app.nodes(node => node.type === 'button')[0].props.onClick(); app.render();
  revoked = true;
  app.refetch(); await settle(); app.render();
  assert.match(app.text(), /This share link is no longer available/);
  assert.doesNotMatch(app.text(), /portrait\.jpg|ImageZoomOverlay/);
  app.unmount();
});
