import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { navigateExternalCheckoutWindow } from '../src/lib/external-checkout-window.ts';

const source = readFileSync(new URL('../src/components/billing/CheckoutProvider.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function harness(locale: string, methods: string[]) {
  let resolveUsage: (data: object) => void = () => {};
  const usage = new Promise<object>((resolve) => { resolveUsage = resolve; });
  let saved = '/stale';
  const windows: string[] = [];
  let usageCalls = 0;
  let cleanup: () => void;
  let choice: any;
  let owner = true;
  const modules: Record<string, any> = {
    react: {
      useRef: (current: unknown) => ({ current }), useCallback: (fn: unknown) => fn,
      useState: (value: unknown) => [value, (next: unknown) => { if (typeof next !== 'boolean') choice = next; }],
      useEffect: (effect: () => () => void) => { cleanup = effect(); }, createContext: () => ({}),
    },
    'react/jsx-runtime': { jsxs: (_: unknown, props: any) => props },
    '@/lib/i18n': { useI18n: () => ({ locale, t: (key: string) => key }) },
    '@/lib/auth-context': { useAuth: () => ({
      userInfo: { user_id: 'a' }, ensureToken: async () => 'token', captureAuthOwner: () => () => owner,
    }) },
    '@/lib/api': { getUsage: () => { usageCalls++; return usage; } },
    '@/lib/checkout-return': { rememberCheckoutReturnPath: () => { saved = '/generate?source=checkout'; } },
    '@/lib/external-checkout-window': {
      openExternalCheckoutWindow: () => windows.push(saved), closeExternalCheckoutWindow: () => {},
    },
  };
  const out: Record<string, any> = {};
  vm.runInNewContext(compiled, { exports: out, require: (name: string) => modules[name] ?? {} });
  const prepare = out.CheckoutProvider({ children: null }).value;
  return {
    prepare, windows, usageCalls: () => usageCalls, choice: () => choice,
    switchAccount: () => { owner = false; }, unmount: () => cleanup(),
    quote: () => resolveUsage({ wallet_offers: { pro_pass: { amount_fen: 2830, methods } } }),
  };
}

test('English and Japanese go directly to the only checkout without requesting wallets', async () => {
  for (const locale of ['en', 'ja']) {
    const ui = harness(locale, ['alipay']);
    const attempt = ui.prepare('pro_pass');
    assert.deepEqual(ui.windows, ['/generate?source=checkout']);
    assert.equal((await attempt).wallet, undefined);
    assert.equal(ui.usageCalls(), 0);
  }
});

test('Chinese checkout never chooses a wallet by locale, remembers the selected quote once', async () => {
  for (const method of [undefined, 'alipay', 'wechat_pay']) {
    const ui = harness('zh', ['alipay', 'wechat_pay']);
    const attempt = ui.prepare('pro_pass');
    ui.quote();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(ui.windows.length, 0);
    const dialog = ui.choice();
    dialog.select(method);
    dialog.select(method);
    const { wallet } = await attempt;
    assert.deepEqual(ui.windows, ['/generate?source=checkout']);
    assert.equal(wallet?.method, method);
    if (method) {
      assert.equal(wallet.confirmed_country, 'CN');
      assert.equal(wallet.amount_fen, 2830);
    } else assert.equal(wallet, undefined);
  }
});

test('Chinese checkout without an enabled offer keeps the original single checkout', async () => {
  const ui = harness('zh', []);
  ui.quote();
  assert.equal((await ui.prepare('pro_pass')).wallet, undefined);
  assert.deepEqual(ui.windows, ['/generate?source=checkout']);
});

test('an older quote or dialog cannot open checkout after an identity or locale change', async () => {
  for (const stale of ['quote', 'dialog']) {
    const ui = harness('zh', ['alipay']);
    const attempt = ui.prepare('pro_pass');
    if (stale === 'quote') ui.unmount();
    ui.quote();
    await new Promise((resolve) => setImmediate(resolve));
    if (stale === 'dialog') { ui.switchAccount(); ui.choice().select('alipay'); }
    assert.equal(await attempt, null);
    assert.equal(ui.windows.length, 0);
  }
});

test('blocked popup falls back to same-tab HTTPS checkout but a closed popup stays closed', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const navigations: string[] = [];
  const url = 'https://checkout.stripe.com/c/pay/test';
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    location: { assign: (target: string) => navigations.push(target) },
  } });
  try {
    assert.equal(navigateExternalCheckoutWindow(null, url), true);
    assert.equal(navigateExternalCheckoutWindow({ closed: true } as Window, url), false);
    assert.equal(navigateExternalCheckoutWindow(null, 'javascript:void(0)'), false);
    assert.deepEqual(navigations, [url]);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
