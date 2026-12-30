import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness } from './helpers/component-harness.ts';

function actionBar(showGuestHistoryLink: boolean, locale = 'en', favorite = false) {
  const calls: string[] = [];
  const app = componentHarness(new URL('../src/features/reviews/components/ReviewActionBar.tsx', import.meta.url), {
    'next/link': { default: 'Link' }, 'lucide-react': {}, '@clerk/nextjs': { SignInButton: 'SignInButton' },
    '@/features/reviews/reviewVisibility': {
      getGalleryState: () => 'not_added',
      getGalleryStateCopy: () => ({ signIn: 'Gallery sign in', add: 'Gallery add', labels: { not_added: 'Private' } }),
    },
  });
  app.render({
    review: { review_id: 'rev_1', favorite, viewer_is_owner: true }, showOwnerActions: true, showGuestHistoryLink,
    locale, actionBusy: null, favoriteCopy: { add: 'Favorite', remove: 'Unfavorite' }, exportLabel: 'Export', shareLabel: 'Share',
    onGalleryToggle: () => calls.push('gallery'), onFavoriteToggle: () => calls.push('favorite'),
    onShareLink: () => calls.push('share'), onExportSummary: () => calls.push('export'),
    onDeleteReview: () => calls.push('delete'), t: (key: string) => key,
  }, 'ReviewActionBar');
  return { app, calls };
}
const clickAll = (app: ReturnType<typeof actionBar>['app']) =>
  app.nodes(node => node.type === 'button').forEach(node => node.props.onClick?.());

test('a guest is told to sign in before favoriting and returns to the same critique', () => {
  for (const [locale, label] of [['en', /Sign in to favorite/], ['zh', /登录后收藏/], ['ja', /ログインしてお気に入りに追加/]] as const) {
    for (const favorite of [false, true]) {
      const { app, calls } = actionBar(true, locale, favorite);
      assert.match(app.text(), label);
      assert.doesNotMatch(app.text(), /"(Favorite|Unfavorite)"/);
      const triggers = app.nodes(node => node.type === 'SignInButton');
      assert.equal(triggers.length, 2);
      for (const trigger of triggers) {
        assert.equal(trigger.props.fallbackRedirectUrl, '/reviews/rev_1');
        assert.equal(trigger.props.signUpFallbackRedirectUrl, '/reviews/rev_1');
      }
      const button = app.nodes(node => node.type === 'button' && node.props['aria-describedby'])[0];
      assert.equal(app.nodes(node => node.props.id === button.props['aria-describedby']).length, 1);
      clickAll(app);
      assert.deepEqual(calls, ['share', 'export', 'delete'], 'other guest actions keep working');
      app.unmount();
    }
  }
});

test('a signed-in owner keeps the normal favorite toggle', () => {
  for (const favorite of [false, true]) {
    const { app, calls } = actionBar(false, 'en', favorite);
    assert.equal(app.nodes(node => node.type === 'SignInButton').length, 0);
    const toggle = app.nodes(node => node.type === 'button' && node.props['aria-pressed'] !== undefined)[0];
    assert.equal(toggle.props['aria-pressed'], favorite);
    clickAll(app);
    assert.deepEqual(calls, ['gallery', 'favorite', 'share', 'export', 'delete']);
    app.unmount();
  }
});
