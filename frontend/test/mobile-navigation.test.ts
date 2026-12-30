import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { enTranslations } from '../src/lib/i18n-en.ts';
import { zhTranslations } from '../src/lib/i18n-zh.ts';
import { jaTranslations } from '../src/lib/i18n-ja.ts';
import { getBlogUi } from '../src/lib/blog-ui.ts';

const require = createRequire(import.meta.url);
const dictionaries = { zh: zhTranslations, en: enTranslations, ja: jaTranslations };
const LOCALES = ['zh', 'en', 'ja'] as const;

interface NavHarness {
  locale: (typeof LOCALES)[number];
  pathname: string;
  userInfo: { plan: 'guest' | 'free' | 'pro'; auth_provider?: string } | null;
  clerkSignedIn: boolean;
  canReadNotifications: boolean;
  practiceEnabled: boolean | null;
  open: boolean;
}

const globals = globalThis as typeof globalThis & { __navHarness: NavHarness; __navDictionaries: typeof dictionaries };
globals.__navDictionaries = dictionaries;

function moduleUrl(source: string, imports: Record<string, string> = {}): string {
  let code = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  for (const [specifier, url] of Object.entries({
    'react/jsx-runtime': pathToFileURL(require.resolve('react/jsx-runtime')).href,
    ...imports,
  })) {
    code = code.replaceAll(`from '${specifier}'`, `from ${JSON.stringify(url)}`).replaceAll(`from "${specifier}"`, `from ${JSON.stringify(url)}`);
  }
  return `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
}

const source = (path: string) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');
const lucideUrl = pathToFileURL(require.resolve('lucide-react/dist/esm/lucide-react.js')).href;
const shared = {
  'lucide-react': lucideUrl,
  'next/link': moduleUrl('export default function Link({ href, children, onClick, ...props }) { return <a href={href} {...props}>{children}</a>; }'),
  'next/navigation': moduleUrl('export const usePathname = () => globalThis.__navHarness.pathname; export const useRouter = () => ({ push() {}, refresh() {} });'),
  '@/lib/i18n': moduleUrl(`export const LOCALE_LABELS = { zh: '中文', en: 'English', ja: '日本語' };
export const useI18n = () => { const { locale } = globalThis.__navHarness; return { locale, setLocale() {}, t: (key) => globalThis.__navDictionaries[locale][key] ?? key }; };`),
  '@/lib/retake-coach-copy': moduleUrl('export const getRetakeCoachCopy = () => ({ nav: "Retake Coach", navShort: "Retake" });'),
};
const { default: MobileTabBar } = await import(moduleUrl(await source('components/layout/MobileTabBar.tsx'), {
  ...shared,
  '@/features/practice/usePracticeEnabled': moduleUrl('export const usePracticeEnabled = () => globalThis.__navHarness.practiceEnabled;'),
}));
const { HeaderRightControls } = await import(moduleUrl(await source('components/layout/HeaderControls.tsx'), {
  ...shared,
  // Effects do not run in static markup, so `false` state is the one that means "menu open" here.
  react: moduleUrl(`export const useState = (value) => [value === false ? globalThis.__navHarness.open : value, () => {}];
export const useRef = () => ({ current: null }); export const useEffect = () => {};`),
  '@clerk/nextjs': moduleUrl(`export const Show = ({ when, children }) => (when === 'signed-in') === globalThis.__navHarness.clerkSignedIn ? children : null;
export const SignInButton = ({ children, fallbackRedirectUrl }) => <span data-auth="sign-in" data-return={fallbackRedirectUrl}>{children}</span>;
export const SignUpButton = ({ children, fallbackRedirectUrl }) => <span data-auth="sign-up" data-return={fallbackRedirectUrl}>{children}</span>;
export const UserButton = () => <i data-user-button />;`),
  '@/lib/auth-context': moduleUrl(`export const useAuth = () => ({ userInfo: globalThis.__navHarness.userInfo, logout() {} });
export const planColor = () => ''; export const planLabel = (plan) => ({ free: 'Free', pro: 'Pro' })[plan];`),
  '@/lib/blog-ui': pathToFileURL(require.resolve('../src/lib/blog-ui.ts')).href,
  '@/lib/hooks/useOnClickOutside': moduleUrl('export default function useOnClickOutside() {}'),
  '@/lib/theme-context': moduleUrl('export const useTheme = () => ({ theme: "dark", toggleTheme() {} });'),
  '@/features/notifications/NotificationBell': moduleUrl('export default () => globalThis.__navHarness.canReadNotifications ? <a data-bell href="/account/notifications" /> : null;'),
  '@/features/notifications/NotificationProvider': moduleUrl('export const useNotifications = () => globalThis.__navHarness;'),
}));

function setHarness(overrides: Partial<NavHarness> = {}) {
  globals.__navHarness = {
    locale: 'en', pathname: '/workspace', userInfo: null, clerkSignedIn: false,
    canReadNotifications: false, practiceEnabled: false, open: true, ...overrides,
  };
}

function renderControls(overrides: Partial<NavHarness> = {}) {
  setHarness(overrides);
  const { userInfo } = globals.__navHarness;
  const formal = userInfo && userInfo.plan !== 'guest' ? userInfo : null;
  const html = renderToStaticMarkup(createElement(HeaderRightControls, {
    headerVisibility: { userInfo: formal, showAuthenticatedControls: Boolean(formal), showMobileTabs: true, showUsageNav: true },
  }));
  const start = html.indexOf('id="header-mobile-menu"');
  return { html, menu: start === -1 ? '' : html.slice(start) };
}

const escaped = (text: string) => text.replaceAll('&', '&amp;');
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);

test('phone menu leads with home, quota and plans, and Lens Notes in every locale and identity', () => {
  for (const locale of LOCALES) {
    for (const userInfo of [null, { plan: 'guest' }, { plan: 'free' }, { plan: 'pro', auth_provider: 'clerk' }] as const) {
      const { menu } = renderControls({ locale, userInfo });
      assert.deepEqual(hrefs(menu).slice(0, 3), [`/${locale}`, '/account/usage', `/${locale}/blog`]);
      assert.ok(menu.includes(escaped(dictionaries[locale].nav_usage_plans)));
      assert.ok(menu.includes(getBlogUi(locale).navLabel));
      assert.ok(menu.includes(dictionaries[locale].theme_dark));
      for (const label of ['中文', 'English', '日本語']) assert.ok(menu.includes(label));
    }
  }
});

test('phone menu keeps account pages, the plan name and the inbox behind a formal identity', () => {
  const privateLinks = ['/account/reviews', '/account/generations', '/account/notifications', '/account/profile'];
  for (const userInfo of [null, { plan: 'guest' }] as const) {
    const { menu } = renderControls({ userInfo, canReadNotifications: true });
    for (const href of privateLinks) assert.ok(!hrefs(menu).includes(href), href);
    assert.doesNotMatch(menu, />Free<|>Pro</);
  }
  const free = renderControls({ userInfo: { plan: 'free' }, canReadNotifications: true }).menu;
  for (const href of privateLinks) assert.ok(hrefs(free).includes(href), href);
  assert.match(free, />Free</);
  assert.ok(!hrefs(renderControls({ userInfo: { plan: 'free' } }).menu).includes('/account/notifications'));
});

test('guests get sign-in and sign-up in the phone top bar with the existing return path', () => {
  const { html } = renderControls({ open: false });
  assert.deepEqual([...html.matchAll(/data-auth="([^"]+)" data-return="([^"]+)"/g)].map((match) => [match[1], match[2]]), [
    ['sign-in', '/workspace'],
    ['sign-up', '/workspace'],
  ]);
  assert.match(html, /data-auth="sign-up"[^>]*><button type="button" class="inline-flex /, 'sign-up is not hidden on phones');

  const signedIn = renderControls({ userInfo: { plan: 'free', auth_provider: 'clerk' }, clerkSignedIn: true, open: false }).html;
  assert.doesNotMatch(signedIn, /data-auth=/);
  assert.equal(signedIn.match(/data-user-button/g)?.length, 1);
});

test('sign-out moves into the phone menu for legacy sessions only', () => {
  const legacy = renderControls({ userInfo: { plan: 'free' }, clerkSignedIn: false });
  assert.ok(legacy.menu.includes(enTranslations.logout));
  for (const userInfo of [null, { plan: 'free', auth_provider: 'clerk' }] as const) {
    assert.ok(!renderControls({ userInfo }).menu.includes(enTranslations.logout));
  }
});

test('tablet dropdown offers every account action the narrow bar hides', () => {
  const dropdown = (overrides: Partial<NavHarness>) => {
    const { html } = renderControls(overrides);
    return html.slice(html.indexOf('id="header-quick-links"'), html.indexOf('id="header-mobile-menu"'));
  };
  assert.match(dropdown({ userInfo: { plan: 'free' } }), new RegExp(`lg:hidden"[^]*?${enTranslations.logout}`));
  const stale = dropdown({ userInfo: { plan: 'free', auth_provider: 'clerk' } });
  assert.match(stale, /data-auth="sign-in" data-return="\/workspace"><button type="button" class="[^"]*lg:hidden"/);
  assert.match(stale, /data-auth="sign-up" data-return="\/workspace"><button type="button" class="[^"]*xl:hidden"/);
});

test('current phone menu entry is marked, and home does not claim localized subpages', () => {
  const current = (pathname: string) => [...renderControls({ pathname }).menu.matchAll(/<a href="([^"]+)" aria-current="page"/g)].map((match) => match[1]);
  assert.deepEqual(current('/en'), ['/en']);
  assert.deepEqual(current('/en/blog/some-post'), ['/en/blog']);
  assert.deepEqual(current('/account/usage'), ['/account/usage']);
});

test('bottom tabs keep their order and follow the practice flag', () => {
  const order = ['/workspace', '/gallery', '/retake', '/generate', '/account/practice'];
  for (const locale of LOCALES) {
    for (const practiceEnabled of [true, false, null]) {
      setHarness({ locale, practiceEnabled, pathname: '/gallery/rev_1' });
      const html = renderToStaticMarkup(createElement(MobileTabBar));
      assert.deepEqual(hrefs(html), practiceEnabled ? order : order.slice(0, 4));
      assert.equal(html.match(/aria-current="page"/g)?.length, 1);
      assert.match(html, /<a href="\/gallery" aria-current="page"/);
      assert.ok(html.includes(`aria-label="${dictionaries[locale].nav_primary_label}"`));
    }
  }
});

test('workspace quota summary links to the usage page', async () => {
  const { QuotaBanner } = await import(moduleUrl(await source('features/workspace/components/QuotaBanner.tsx'), {
    ...shared,
    '@/lib/auth-context': moduleUrl('export const planLabel = (plan) => plan; export const planColor = () => "";'),
    '@/components/ui/Badge': moduleUrl('export default ({ children }) => children;'),
    '@/components/auth/AuthUnavailableNotice': moduleUrl('export default () => null;'),
    '@/components/auth/ClerkSignInTrigger': moduleUrl('export default ({ children }) => <button>{children}</button>;'),
    '@/components/billing/ProMonthlyUsageNotice': moduleUrl('export default () => null;'),
  }));
  for (const [plan, remainingQuota] of [['guest', 0], ['guest', 1], ['free', 3], ['pro', null]] as const) {
    const html = renderToStaticMarkup(createElement(QuotaBanner, {
      usage: { plan }, usageError: false, remainingQuota, totalQuota: remainingQuota === null ? null : 3, reviewMode: 'flash',
      t: (key: keyof typeof enTranslations) => enTranslations[key],
    }));
    const link = html.match(/<a href="\/account\/usage"[^>]*>(.*?)<\/a>/)?.[1];
    assert.ok(link, `${plan} summary is a link`);
    assert.ok(link.includes(escaped(enTranslations.nav_usage_plans)));
    assert.doesNotMatch(link, /<button/, 'no control nested inside the link');
  }
});
