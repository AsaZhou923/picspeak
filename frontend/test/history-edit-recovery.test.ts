import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, deferred, settle } from './helpers/component-harness.ts';
import * as organization from '../src/features/reviews/reviewOrganization.ts';

const t = (key: string) => key;
const coded = (code: string) => Object.assign(new Error('raw backend text'), { name: 'ApiException', code });
const record = (id: string, extra: Record<string, unknown> = {}) => ({
  review_id: id, photo_id: `photo-${id}`, created_at: '2026-12-20T00:00:00Z', image_type: 'landscape',
  final_score: 7.4, status: 'SUCCEEDED', mode: 'flash', tags: ['old'], note: 'old note', ...extra,
});
const visible = (id: string, extra: Record<string, unknown> = {}) => ({
  review_id: id, gallery_visible: false, gallery_audit_status: 'none', gallery_added_at: null, share_enabled: false, ...extra,
});
const LEADS = Object.fromEntries([
  'loadFailed', 'loadMoreFailed', 'saveFailed', 'saveUnconfirmed', 'createShareFailed', 'revokeShareFailed', 'addGalleryFailed',
  'removeGalleryFailed', 'stopAllFailed', 'refreshFailed', 'readbackFailed', 'tryAgain', 'discardDraft',
].map((key) => [key, key]));

function history(api: Record<string, any> = {}, options: { view?: string; practice?: Record<string, any>; confirm?: () => boolean } = {}) {
  let auth: any = { userInfo: { user_id: 'owner', plan: 'free', access_token: 'token-1' }, isLoading: false, ensureToken: async () => 'token-1' };
  let translate = t;
  const params = new URLSearchParams(options.view ? { view: options.view } : {});
  const app = componentHarness(new URL('../src/app/(app)/account/reviews/page.tsx', import.meta.url), {
    'next/link': { default: 'Link' }, 'lucide-react': {},
    'next/navigation': { useRouter: () => ({ replace() {} }), usePathname: () => '/account/reviews', useSearchParams: () => params },
    '@/lib/auth-context': { useAuth: () => auth }, '@/lib/i18n': { useI18n: () => ({ t: translate, locale: 'en' }) },
    '@/lib/api': { isAbortError: (e: Error) => e.name === 'AbortError', ...options.practice },
    '@/lib/photo-preview-cache': {}, '@/lib/review-thumbnail-cache': {},
    '@/components/ActiveTasks': { default: 'ActiveTasks' },
    '@/components/ui/DeleteConfirmDialog': { DeleteConfirmDialog: 'DeleteConfirmDialog' },
    '@/lib/error-utils': { formatUserFacingError: (_t: unknown, err: any, fallback: string) => err.code ?? fallback },
    '@/lib/review-growth': { buildHistoryGrowthSnapshot: () => ({ practiceTheme: { dimension: 'composition', intensity: 1, reviewCount: 1 } }) },
    '@/components/marketing/ProPromoCard': { default: 'ProPromoCard' }, '@/lib/pro-conversion': { getProUpgradeTriggerCopy: () => ({}) },
    '@/lib/date-filters': { displayDateToIso: () => '', isInvalidCompletedDate: () => false },
    '@/lib/review-history-copy': { getHistoryCopy: () => ({ apply: 'Apply', reset: 'Reset', ...LEADS }), getHistoryGrowthCopy: () => ({}), getHistoryPracticeThemeCopy: () => ({}), getImageTypeLabel: () => '' },
    '@/features/reviews/components/ReviewHistoryPanels': { DateFilterField: 'DateFilterField', ReviewCard: 'ReviewCard', ReviewGrowthPanel: 'ReviewGrowthPanel', ReviewHistorySkeletonList: 'ReviewHistorySkeletonList' },
    '@/features/reviews/components/GalleryConfirmDialog': { GalleryConfirmDialog: 'GalleryConfirmDialog' },
    '@/features/reviews/components/RetakeProgressPanel': { RetakeProgressPanel: 'RetakeProgressPanel' },
    '@/lib/review-page-copy': { getGalleryActionCopy: () => ({ doneApproved: 'approved', pendingAdd: 'pending' }) }, '@/lib/retake-coach-copy': { getRetakeCoachCopy: () => ({}) },
    '@/features/practice/journal': { isFreshPracticeRequest: (id: number, current: number, signal?: AbortSignal) => id === current && !signal?.aborted },
    '@/features/practice/components/PracticeJournalPanels': {
      LegacyRetakeList: 'LegacyRetakeList', PracticeJournalEmpty: 'PracticeJournalEmpty', PracticeJournalLoading: 'PracticeJournalLoading',
      PracticeSessionCard: 'PracticeSessionCard', PracticeSessionDetail: 'PracticeSessionDetail', PracticeSummaryPanel: 'PracticeSummaryPanel',
    },
    '@/features/reviews/components/ReviewOrganizationPanel': { ReviewOrganizationPanel: 'ReviewOrganizationPanel' },
    '@/features/reviews/components/ReviewVisibilityPanel': { ReviewVisibilityPanel: 'ReviewVisibilityPanel' },
    '@/features/reviews/api/reviewOrganizationApi': {
      getOrganizedMyReviews: async () => ({ items: [record('a'), record('b')], next_cursor: null }),
      getReviewVisibility: async (id: string) => visible(id),
      ...api,
    },
  }, { window: { confirm: options.confirm ?? (() => true) } });
  const flush = async () => { app.render(); await settle(); app.render(); await settle(); app.render(); };
  const one = (type: string) => app.nodes((node) => node.type === type)[0];
  return {
    ...app, flush,
    org: () => one('ReviewOrganizationPanel').props,
    vis: () => one('ReviewVisibilityPanel').props,
    dialog: () => one('GalleryConfirmDialog')?.props,
    cards: () => app.nodes((node) => node.type === 'ReviewCard').map((node) => node.props.item.review_id),
    button: (label: string) => app.nodes((node) => node.type === 'button' && JSON.stringify(node.props.children ?? '').includes(label))[0],
    applyTag(value: string) {
      app.nodes((node) => node.type === 'input' && node.props.type === 'search')[1].props.onChange({ target: { value } });
      app.render();
      this.button('Apply').props.onClick();
    },
    setAuth(patch: any) { auth = { ...auth, ...patch }; },
    setTranslator(next: typeof t) { translate = next; },
  };
}

test('history: a failed first load offers a retry that recovers the list', async () => {
  let calls = 0;
  const app = history({ getOrganizedMyReviews: async () => {
    if (++calls === 1) throw coded('SERVICE_UNAVAILABLE');
    return { items: [record('a')], next_cursor: null };
  } });
  await app.flush();
  assert.match(app.text(), /loadFailed SERVICE_UNAVAILABLE/);
  assert.doesNotMatch(app.text(), /raw backend text/);
  app.button('reviews_err_retry').props.onClick();
  await app.flush();
  assert.deepEqual(app.cards(), ['a']);
  assert.doesNotMatch(app.text(), /loadFailed/);
  app.unmount();
});

test('history: a failed next page keeps loaded records and retries the same cursor', async () => {
  const cursors: string[] = [];
  const app = history({ getOrganizedMyReviews: async (_token: string, query: { cursor?: string }) => {
    if (!query.cursor) return { items: [record('a')], next_cursor: 'page-2' };
    cursors.push(query.cursor);
    if (cursors.length === 1) throw coded('RATE_LIMITED');
    return { items: [record('b')], next_cursor: null };
  } });
  await app.flush();
  app.button('reviews_load_more').props.onClick();
  await app.flush();
  assert.deepEqual(app.cards(), ['a']);
  assert.match(app.text(), /loadMoreFailed RATE_LIMITED/);
  app.button('reviews_err_retry').props.onClick();
  await app.flush();
  assert.deepEqual(cursors, ['page-2', 'page-2']);
  assert.deepEqual(app.cards(), ['a', 'b']);
  app.unmount();
});

test('history: a failed save keeps the list and selection, stays with its record and can be repeated', async () => {
  let fail = true;
  const saved: string[] = [];
  const app = history({ updateOrganizedReviewMeta: async (id: string, payload: any) => {
    if (fail) throw coded('SERVICE_UNAVAILABLE');
    saved.push(id);
    return visible(id, payload);
  } });
  await app.flush();
  app.org().onSelect('b');
  await app.flush();
  const payload = { tags: ['new'], note: 'new note' };
  await app.org().onSave(payload);
  await app.flush();
  assert.deepEqual(app.cards(), ['a', 'b']);
  assert.equal(app.org().item.review_id, 'b');
  assert.match(app.org().error, /saveFailed SERVICE_UNAVAILABLE/);
  assert.deepEqual(app.org().unsaved, payload);
  assert.equal(app.org().busy, false);

  app.org().onSelect('a');
  await app.flush();
  assert.equal(app.org().error, '');
  assert.equal(app.org().unsaved, undefined);
  app.org().onSelect('b');
  await app.flush();
  assert.deepEqual(app.org().unsaved, payload);

  fail = false;
  await app.org().onSave(payload);
  await app.flush();
  assert.deepEqual(saved, ['b']);
  assert.equal(app.org().error, '');
  assert.equal(app.org().status, 'saved');
  assert.equal(app.org().item.note, 'new note');
  assert.equal(app.org().unsaved, null);
  app.unmount();
});

test('history: a save finishing after a switch reports on its own record and runs once', async () => {
  const late = deferred<any>();
  let calls = 0;
  const app = history({ updateOrganizedReviewMeta: () => { calls++; return late.promise; } });
  await app.flush();
  const { onSave } = app.org();
  void onSave({ tags: ['x'], note: 'x' });
  void onSave({ tags: ['x'], note: 'x' });
  await app.flush();
  assert.equal(calls, 1);
  app.org().onDiscard();
  app.org().onSelect('b');
  await app.flush();
  assert.equal(app.org().busy, false);
  late.reject(coded('CONFLICT'));
  await app.flush();
  assert.equal(app.org().error, '');
  app.org().onSelect('a');
  await app.flush();
  assert.match(app.org().error, /CONFLICT/);
  assert.deepEqual(app.org().unsaved, { tags: ['x'], note: 'x' });
  app.unmount();
});

const WRITES = [
  ['onCreateShare', 'createOrganizedReviewShare', 'createShareFailed', { share_enabled: false }, { share_enabled: true }],
  ['onRevokeShare', 'revokeReviewShare', 'revokeShareFailed', { share_enabled: true }, { share_enabled: false }],
  ['onStopAll', 'disableReviewPublicVisibility', 'stopAllFailed', { share_enabled: true, gallery_visible: true }, { share_enabled: false, gallery_visible: false }],
  ['onRemoveGallery', 'updateOrganizedReviewMeta', 'removeGalleryFailed', { gallery_visible: true }, { gallery_visible: false }],
  ['onAddGallery', 'updateOrganizedReviewMeta', 'addGalleryFailed', { gallery_visible: false }, { gallery_visible: true }],
] as const;

/** `lost` applies the change but drops its response; `readsFail` blocks the status read. */
function sharing([handler, api, , before, after]: typeof WRITES[number]) {
  const server = { state: { ...before } as Record<string, unknown>, writes: 0, mode: 'rejected', readsFail: false };
  const app = history({
    [api]: async (id: string) => {
      server.writes++;
      if (server.mode !== 'rejected') server.state = { ...server.state, ...after };
      if (server.mode !== 'ok') throw coded('SERVICE_UNAVAILABLE');
      return visible(id, server.state);
    },
    getReviewVisibility: async (id: string) => {
      if (server.readsFail) throw coded('UPSTREAM_ERROR');
      return visible(id, id === 'a' ? server.state : {});
    },
  });
  const act = async () => {
    app.vis()[handler]();
    app.render();
    if (handler === 'onAddGallery') app.dialog().onConfirm();
    await app.flush();
  };
  return { app, server, act };
}

for (const write of WRITES) {
  const [handler, , lead] = write;
  const publishes = handler === 'onAddGallery' || handler === 'onCreateShare';

  test(`history: ${lead} stays in the sharing panel and can be recovered`, async () => {
    const { app, server, act } = sharing(write);
    await app.flush();
    await act();
    assert.deepEqual(app.cards(), ['a', 'b']);
    assert.equal(app.vis().error, `${lead} SERVICE_UNAVAILABLE`);
    assert.ok(app.vis().visibility);
    server.mode = 'ok';
    app.vis().onRetry();
    await app.flush();
    if (publishes) {
      assert.equal(server.writes, 1, 'a retry alone must not publish');
      if (handler === 'onAddGallery') app.dialog().onConfirm();
      else app.vis().onCreateShare();
      await app.flush();
    }
    assert.equal(server.writes, 2);
    assert.equal(app.vis().error, '');
    assert.equal(app.vis().busy, false);
    app.unmount();
  });

  test(`history: ${lead} is not reported when only the response was lost`, async () => {
    const { app, server, act } = sharing(write);
    await app.flush();
    server.mode = 'lost';
    await act();
    assert.equal(server.writes, 1);
    assert.equal(app.vis().error, '');
    assert.equal(app.vis().busy, false);
    app.unmount();
  });

  test(`history: ${lead} with an unknown outcome is checked before anything is repeated`, async () => {
    const { app, server, act } = sharing(write);
    await app.flush();
    server.mode = 'lost';
    server.readsFail = true;
    await act();
    assert.equal(app.vis().visibility, null);
    app.vis().onRetry();
    await app.flush();
    assert.equal(server.writes, 1, 'no write while the status is unreadable');
    assert.match(app.vis().error, new RegExp(lead));
    server.readsFail = false;
    app.vis().onRetry();
    await app.flush();
    assert.equal(server.writes, 1);
    assert.equal(app.vis().error, '');
    assert.equal(app.dialog(), undefined);
    app.unmount();
  });

  test(`history: ${lead} clears when returning to the record shows it took effect`, async () => {
    const { app, server, act } = sharing(write);
    await app.flush();
    server.mode = 'lost';
    server.readsFail = true;
    await act();
    app.org().onSelect('b');
    await app.flush();
    server.readsFail = false;
    app.org().onSelect('a');
    await app.flush();
    assert.equal(app.vis().error, '');
    assert.equal(server.writes, 1);
    app.unmount();
  });
}

test('history: a gallery submission that lands while its confirmation is open is not sent again', async () => {
  const { app, server, act } = sharing(WRITES[4]);
  await app.flush();
  await act();
  app.vis().onRetry();
  await app.flush();
  server.state = { gallery_visible: true, gallery_audit_status: 'approved' };
  app.dialog().onConfirm();
  await app.flush();
  assert.equal(server.writes, 1);
  assert.equal(app.vis().status, 'approved');
  app.unmount();
});

test('history: a created share whose status cannot be read back is not reported as a failed share', async () => {
  let created = 0;
  let reads = 0;
  const app = history({
    createOrganizedReviewShare: async () => { created++; },
    getReviewVisibility: async (id: string) => {
      if (++reads === 2) throw coded('SERVICE_UNAVAILABLE');
      return visible(id, { share_enabled: reads > 2 });
    },
  });
  await app.flush();
  app.vis().onCreateShare();
  await app.flush();
  assert.equal(app.vis().error, 'readbackFailed SERVICE_UNAVAILABLE');
  assert.equal(app.vis().visibility, null);
  assert.equal(app.vis().onRetry, undefined);
  app.vis().onRefresh();
  await app.flush();
  assert.equal(created, 1);
  assert.equal(app.vis().visibility.share_enabled, true);
  assert.equal(app.vis().error, '');
  app.unmount();
});

test('history: a slow status read for the previous record never shows on the new one', async () => {
  const late = deferred<any>();
  const app = history({ getReviewVisibility: async (id: string) => (id === 'a' ? late.promise : visible(id)) });
  await app.flush();
  app.org().onSelect('b');
  await app.flush();
  late.resolve(visible('a', { share_enabled: true, share_url: 'https://example.test/a' }));
  await app.flush();
  assert.equal(app.vis().visibility.review_id, 'b');
  assert.equal(app.vis().busy, false);
  app.unmount();
});

test('history: token renewal and a language change keep the list and a save in flight', async () => {
  const late = deferred<any>();
  let lists = 0;
  const app = history({
    getOrganizedMyReviews: async () => { lists++; return { items: [record('a')], next_cursor: null }; },
    updateOrganizedReviewMeta: () => late.promise,
  });
  await app.flush();
  void app.org().onSave({ tags: ['kept'], note: 'kept' });
  app.setAuth({ userInfo: { user_id: 'owner', plan: 'free', access_token: 'token-2' }, ensureToken: async () => 'token-2' });
  app.setTranslator((key) => `translated:${key}`);
  await app.flush();
  assert.equal(lists, 1);
  assert.equal(app.org().busy, true);
  late.resolve(visible('a', { tags: ['kept'], note: 'kept' }));
  await app.flush();
  assert.equal(app.org().item.note, 'kept');
  assert.equal(app.org().status, 'saved');
  app.unmount();
});

test('history: a save that lands during a list reload triggers a fresh read', async () => {
  const save = deferred<any>();
  const staleList = deferred<any>();
  let lists = 0;
  const app = history({
    getOrganizedMyReviews: async () => {
      lists++;
      if (lists === 2) return staleList.promise;
      return { items: [record('a', lists === 3 ? { note: 'fresh' } : {})], next_cursor: null };
    },
    updateOrganizedReviewMeta: () => save.promise,
  });
  await app.flush();
  void app.org().onSave({ tags: ['old'], note: 'fresh' });
  app.applyTag('old');
  await app.flush();
  save.resolve(visible('a', { tags: ['old'], note: 'fresh' }));
  await app.flush();
  staleList.resolve({ items: [record('a')], next_cursor: null });
  await app.flush();
  assert.equal(lists, 3);
  assert.equal(app.org().item.note, 'fresh');
  app.unmount();
});

test('history: filters and the practice tab ask before dropping an unsaved draft', async () => {
  let allow = false;
  let asked = 0;
  let lists = 0;
  const app = history(
    { getOrganizedMyReviews: async () => { lists++; return { items: [record('a')], next_cursor: null }; } },
    { confirm: () => { asked++; return allow; } },
  );
  await app.flush();
  app.org().onDirtyChange(true);
  app.button('Apply').props.onClick();
  assert.equal(asked, 0, 'unchanged filters do not reload the list');
  app.applyTag('old');
  app.button('history_tab_practice').props.onClick();
  await app.flush();
  assert.equal(asked, 2);
  assert.equal(lists, 1);
  assert.ok(app.org());
  allow = true;
  app.button('Apply').props.onClick();
  await app.flush();
  assert.equal(lists, 2);
  allow = false;
  app.org().onDirtyChange(true);
  app.button('Reset').props.onClick();
  await app.flush();
  assert.equal(asked, 4);
  assert.equal(lists, 2);
  app.unmount();
});

test('history: failed private work is gone after an identity change', async () => {
  const app = history({ updateOrganizedReviewMeta: async () => { throw coded('CONFLICT'); } });
  await app.flush();
  await app.org().onSave({ tags: ['secret'], note: 'secret' });
  await app.flush();
  assert.match(app.text(), /secret/);
  app.setAuth({ userInfo: { user_id: 'other', plan: 'free', access_token: 'other' }, ensureToken: async () => 'other' });
  await app.flush();
  assert.doesNotMatch(app.text(), /secret|CONFLICT/);
  app.unmount();
});

test('history: a failed practice update keeps the journal and retries beside its card', async () => {
  const updates: string[] = [];
  const session = (lifecycle: string) => ({ session_id: 's1', lifecycle });
  const app = history({}, { view: 'practice', practice: {
    getPracticeSessions: async () => ({ items: [session(updates.length > 1 ? 'archived' : 'active')], next_cursor: null }),
    getPracticeSession: async () => session('active'),
    getPracticeSummary: async () => ({}),
    getPracticeLegacyComparisons: async () => ({ items: [], next_cursor: null }),
    updatePracticeSession: async (_id: string, patch: { lifecycle: string }) => {
      updates.push(patch.lifecycle);
      if (updates.length === 1) throw coded('SERVICE_UNAVAILABLE');
      return session(patch.lifecycle);
    },
  } });
  await app.flush();
  const card = () => app.nodes((node) => node.type === 'PracticeSessionCard')[0];
  await card().props.onLifecycle('archived');
  await app.flush();
  assert.ok(card());
  assert.match(app.text(), /SERVICE_UNAVAILABLE/);
  app.button('reviews_err_retry').props.onClick();
  await app.flush();
  assert.deepEqual(updates, ['archived', 'archived']);
  assert.equal(card().props.item.lifecycle, 'archived');
  assert.doesNotMatch(app.text(), /SERVICE_UNAVAILABLE/);
  app.unmount();
});

test('history: a practice update finishing after a filter change refreshes only the current filter', async () => {
  const update = deferred<any>();
  const requests: { lifecycle: string; signal: AbortSignal; reply: { promise: Promise<any>; resolve: (value: any) => void } }[] = [];
  const app = history({}, { view: 'practice', practice: {
    getPracticeSessions: (_token: string, query: { lifecycle: string }, signal: AbortSignal) => {
      const reply = deferred<any>();
      requests.push({ lifecycle: query.lifecycle, signal, reply });
      return reply.promise;
    },
    getPracticeSession: async () => ({ session_id: 's1', lifecycle: 'active' }),
    getPracticeSummary: async () => ({}),
    getPracticeLegacyComparisons: async () => ({ items: [], next_cursor: null }),
    updatePracticeSession: () => update.promise,
  } });
  const page = (id: string, lifecycle: string) => ({ items: [{ session_id: id, lifecycle }], next_cursor: null });
  const cards = () => app.nodes((node) => node.type === 'PracticeSessionCard');
  await app.flush();
  requests[0].reply.resolve(page('s1', 'active'));
  await app.flush();
  cards()[0].props.onLifecycle('completed');
  app.nodes((node) => node.type === 'select')[0].props.onChange({ target: { value: 'archived' } });
  await app.flush();
  update.resolve({ session_id: 's1', lifecycle: 'completed' });
  await app.flush();
  assert.deepEqual(requests.map((request) => request.lifecycle), ['all', 'archived', 'archived']);
  assert.deepEqual(requests.map((request) => request.signal.aborted), [true, true, false]);
  requests[1].reply.resolve(page('stale', 'archived'));
  requests[2].reply.resolve(page('s2', 'archived'));
  await app.flush();
  assert.deepEqual(cards().map((node) => node.props.item.session_id), ['s2']);
  assert.equal(app.nodes((node) => node.type === 'PracticeJournalLoading').length, 0);
  app.unmount();
});

test('history: withdrawing a failed draft drops its text and error', async () => {
  const app = history({ updateOrganizedReviewMeta: async () => { throw coded('CONFLICT'); } });
  await app.flush();
  await app.org().onSave({ tags: [], note: 'gone' });
  await app.flush();
  app.org().onWithdraw();
  app.render();
  assert.equal(app.org().unsaved, null);
  assert.equal(app.org().error, '');
  app.unmount();
});

test('history: withdrawing a failed note during sharing cannot resurrect it after switching records', async () => {
  const share = deferred<any>();
  const app = history({
    updateOrganizedReviewMeta: async () => { throw coded('CONFLICT'); },
    createOrganizedReviewShare: () => share.promise,
  });
  await app.flush();
  await app.org().onSave({ tags: [], note: 'discard this' });
  await app.flush();
  assert.equal(app.org().unsaved.note, 'discard this');
  app.vis().onCreateShare();
  await app.flush();
  assert.equal(app.org().busy, true);
  app.org().onWithdraw();
  share.resolve({});
  await app.flush();
  app.org().onSelect('b');
  await app.flush();
  app.org().onSelect('a');
  await app.flush();
  assert.equal(app.org().unsaved, null);
  assert.equal(app.org().error, '');
  app.unmount();
});

test('history: withdrawing during a save waits for its outcome and never restores the text', async () => {
  const late = deferred<any>();
  const app = history({ updateOrganizedReviewMeta: () => late.promise });
  await app.flush();
  void app.org().onSave({ tags: [], note: 'gone' });
  app.render();
  app.org().onWithdraw();
  app.render();
  assert.equal(app.org().busy, true);
  assert.equal(app.org().unsaved.note, 'gone');
  late.reject(coded('CONFLICT'));
  await app.flush();
  assert.equal(app.org().unsaved, null);
  assert.equal(app.org().error, 'saveUnconfirmed CONFLICT');
  app.org().onSelect('b');
  await app.flush();
  app.org().onSelect('a');
  await app.flush();
  assert.equal(app.org().unsaved, null);
  assert.equal(app.org().error, '');
  app.unmount();
});

test('history editor: typing back to the saved values withdraws the draft once', () => {
  let withdrawn = 0;
  const app = editor();
  app.show({ onWithdraw: () => { withdrawn++; } });
  app.type(1, 'changed');
  app.type(1, 'changed more');
  assert.equal(withdrawn, 0);
  app.type(1, 'old note');
  assert.equal(withdrawn, 1);
  app.show({ item: record('b'), unsaved: { tags: ['x'], note: 'x' } });
  assert.equal(withdrawn, 1);
  app.unmount();
});

function editor() {
  const listeners = { addEventListener() {}, removeEventListener() {} };
  const app = componentHarness(new URL('../src/features/reviews/components/ReviewOrganizationPanel.tsx', import.meta.url), {
    'lucide-react': {}, '@/features/reviews/reviewOrganization': organization,
  }, { window: { ...listeners, confirm: () => true }, document: listeners });
  let props: any = { item: record('a'), items: [record('a'), record('b')], locale: 'en', busy: false, status: '', onSelect() {}, onSave: async () => {} };
  const areas = () => app.nodes((node) => node.type === 'textarea');
  return {
    ...app,
    show(patch: any = {}) { props = { ...props, ...patch }; app.render(props, 'ReviewOrganizationPanel'); },
    type(index: number, value: string) { areas()[index].props.onChange({ target: { value } }); app.render(props, 'ReviewOrganizationPanel'); },
    draft: () => areas().map((node) => node.props.value),
  };
}

test('history editor: a failed save or an unrelated refresh keeps exactly what was typed', () => {
  const app = editor();
  app.show();
  app.type(0, 'old, new,');
  app.type(1, 'line one\nline two');
  app.show({ error: 'not saved' });
  assert.match(app.text(), /not saved/);
  app.show({ item: record('a', { gallery_visible: true, tags: ['old'] }) });
  assert.deepEqual(app.draft(), ['old, new,', 'line one\nline two']);
  app.unmount();
});

test('history editor: a save adopts normalized values but keeps text typed while it ran', () => {
  const app = editor();
  app.show();
  app.type(1, 'line one\nline two');
  app.show({ item: record('a', { note: 'line one line two' }), status: 'saved' });
  assert.deepEqual(app.draft(), ['old', 'line one line two']);
  assert.match(app.text(), /Saved/);

  app.type(1, 'first');
  app.type(1, 'first and more');
  app.show({ item: record('a', { note: 'first' }), status: 'saved' });
  assert.deepEqual(app.draft(), ['old', 'first and more']);
  assert.match(app.text(), /Unsaved|unsaved/);
  app.unmount();
});

test('history editor: switching shows the other record and returning restores an unconfirmed save', () => {
  const app = editor();
  const unsaved = { tags: ['mine'], note: 'mine' };
  app.show();
  app.type(1, 'mine');
  app.show({ item: record('b', { note: 'other' }), unsaved: undefined });
  assert.deepEqual(app.draft(), ['old', 'other']);
  app.show({ item: record('a'), unsaved });
  assert.deepEqual(app.draft(), ['mine', 'mine']);
  app.unmount();
});
