import assert from 'node:assert/strict';
import test from 'node:test';
import { componentHarness, deferred, settle } from './helpers/component-harness.ts';

class ApiException extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const task = { task_id: 'abc', status: 'RUNNING', progress: 70, mode: 'pro', created_at: '2026-12-30T00:00:00Z' };
function harness(kind: 'review' | 'generation', list: (...args: any[]) => Promise<any>, status?: (...args: any[]) => Promise<any>) {
  let owner = 'alice';
  let plan = 'free';
  let timer: (() => Promise<void>) | undefined;
  const events = { addEventListener() {}, removeEventListener() {} };
  const app = componentHarness(new URL('../src/components/ActiveTasks.tsx', import.meta.url), {
    'next/link': { default: 'Link' },
    'lucide-react': {},
    '@/lib/locale': { localeToIntlLocale: () => 'en-US' },
    '@/lib/i18n': { useI18n: () => ({ t: (key: string) => key, locale: 'en' }) },
    '@/lib/api': { requestAccountApi: list, getTask: status, getGenerationTask: status },
    '@/lib/types': { ApiException },
    '@/lib/auth-context': { useAuth: () => ({
      userInfo: owner ? { user_id: owner, plan } : null, token: owner, isLoading: false,
    }) },
  }, {
    document: { ...events, hidden: false },
    window: { ...events, setTimeout(fn: typeof timer) { timer = fn; return 1; }, clearTimeout() { timer = undefined; } },
  });
  return {
    render(next = owner, nextPlan = plan, refreshVersion = 0) {
      owner = next; plan = nextPlan; app.render({ kind, refreshVersion });
    },
    links: () => app.nodes(n => n.type === 'Link').map(n => n.props.href),
    retry: () => app.nodes(n => n.type === 'button')[0].props.onClick(),
    timer: () => timer,
    text: app.text,
    unmount: app.unmount,
  };
}

for (const kind of ['review', 'generation'] as const) {
  test(`${kind} status is owner-scoped and a terminal task is no longer polled`, async () => {
    let calls = 0;
    const app = harness(kind, async (path, options) => {
      assert.equal(path, '/me/active-tasks?kind=' + kind);
      assert.equal(options.token, 'alice');
      return calls++ === 0 ? [task] : [];
    }, async id => {
      assert.equal(id, task.task_id);
      return kind === 'review' ? { status: 'SUCCEEDED', review_id: 'r' } : { status: 'SUCCEEDED', generation_id: 'g' };
    });
    app.render(); await settle(); app.render();
    assert.deepEqual(app.links(), [kind === 'review' ? '/tasks/abc?mode=pro' : '/generation-tasks/abc']);
    assert.match(app.text(), /70%/);
    await app.timer()!(); app.render();
    assert.deepEqual(app.links(), [kind === 'review' ? '/reviews/r' : '/generations/g']);
    assert.equal(app.timer(), undefined);
    app.render('bob');
    assert.deepEqual(app.links(), []);
    app.unmount();
  });
}

test('no anonymous discovery or guest generation lookup; late responses cannot cross accounts', async () => {
  const late = deferred<any>();
  let signal: AbortSignal | undefined;
  const app = harness('generation', async (_, options) => {
    if (options.token === 'alice') { signal = options.signal; return late.promise; }
    return [];
  });
  app.render(''); app.render('alice', 'guest');
  assert.equal(signal, undefined);
  app.render('alice', 'free');
  app.render('bob');
  assert.ok((signal as AbortSignal | undefined)?.aborted);
  late.resolve([task]); await settle(); app.render();
  assert.deepEqual(app.links(), []);
  assert.equal(app.timer(), undefined);
  app.unmount();
});

test('refresh after a temporary failure retains the task and shows its eventual outcome', async () => {
  let calls = 0;
  const app = harness('review', async () => {
    calls++;
    if (calls === 2) throw new ApiException(503, 'private error');
    return calls === 1 ? [task] : [];
  }, async () => ({ status: 'EXPIRED' }));
  app.render(); await settle(); app.render();
  await app.timer()!(); app.render();
  assert.match(app.text(), /task_activity_error/);
  assert.doesNotMatch(app.text(), /private error/);
  assert.deepEqual(app.links(), ['/tasks/abc?mode=pro']);
  app.retry(); await settle(); app.render();
  assert.match(app.text(), /status_expired/);
  assert.doesNotMatch(app.text(), /70%|task_resume/);
  assert.equal(app.timer(), undefined);
  app.unmount();
});

test('resubmission discovery keeps the first task and polling after an unavailable response', async () => {
  let calls = 0;
  const app = harness('review', async () => {
    calls++;
    if (calls === 2) throw new ApiException(503, 'offline');
    return calls === 1 ? [task] : [task, { ...task, task_id: 'second' }];
  });
  app.render(); await settle(); app.render();
  app.render('alice', 'free', 1); await settle(); app.render('alice', 'free', 1);
  assert.equal(calls, 2);
  assert.match(app.text(), /task_activity_error/);
  assert.deepEqual(app.links(), ['/tasks/abc?mode=pro']);
  await app.timer()!(); app.render('alice', 'free', 1);
  assert.deepEqual(app.links(), ['/tasks/abc?mode=pro', '/tasks/second?mode=pro']);
  app.unmount();
});

test('an uncertain submit during discovery rechecks after the first response', async () => {
  let calls = 0;
  const first = deferred<any>();
  const app = harness('generation', async () => ++calls === 1 ? first.promise : [task]);
  app.render();
  app.render('alice', 'free', 1);
  assert.equal(calls, 1);
  first.resolve([]); await settle(); app.render('alice', 'free', 1);
  assert.equal(calls, 2);
  assert.deepEqual(app.links(), ['/generation-tasks/abc']);
  app.unmount();
});

test('one failed status lookup does not block a new task or another result', async () => {
  let checks = 0;
  let fail = true;
  const app = harness('generation',
    async () => ++checks === 1 ? [task, { ...task, task_id: 'second' }] : [{ ...task, task_id: 'new' }],
    async id => {
      if (id === 'abc' && fail) throw new ApiException(503, 'offline');
      return { status: 'SUCCEEDED', generation_id: id };
    });
  app.render(); await settle(); app.render();
  await app.timer()!(); app.render();
  assert.deepEqual(app.links(), ['/generation-tasks/new', '/generation-tasks/abc', '/generations/second']);
  assert.match(app.text(), /task_activity_error/);
  fail = false;
  await app.timer()!(); app.render();
  assert.deepEqual(app.links(), ['/generation-tasks/new', '/generations/abc', '/generations/second']);
  assert.doesNotMatch(app.text(), /task_activity_error/);
  app.unmount();
});
