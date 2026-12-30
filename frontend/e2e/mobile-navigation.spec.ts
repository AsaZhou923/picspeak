import fs from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Layout checks a string test cannot make: nothing in the top bar is cut off,
 * and every menu entry can really be tapped instead of the bottom tabs.
 * Signed-in runs use the isolated user from E2E_FIXTURE_FILE. Only the two
 * rollout answers (inbox, practice) are mocked, so both states are explicit.
 */
const LOCALES = ['zh', 'en', 'ja'] as const;
const PHONES = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
];
const TABLETS = [768, 780, 800, 844, 1023, 1024].map((width) => ({ width, height: 390 }));

test.use({ hasTouch: true });

function registeredUser() {
  const fixturePath = process.env.E2E_FIXTURE_FILE;
  if (!fixturePath) throw new Error('E2E_FIXTURE_FILE is missing. Run scripts/run_e2e_smoke.mjs.');
  return JSON.parse(fs.readFileSync(fixturePath, 'utf8')).registered_user;
}

async function preparePage(page: Page, baseURL: string, locale: string, { signedIn, practice }: { signedIn: boolean; practice: boolean }) {
  await page.context().addCookies([{ name: 'picspeak-locale', value: locale, url: baseURL }]);
  const mock = (path: string, json: object) =>
    page.route(`**/api/v1${path}`, (route) =>
      route.fulfill({
        json,
        headers: { 'access-control-allow-origin': new URL(baseURL).origin, 'access-control-allow-credentials': 'true' },
      })
    );
  await mock('/practice/config', { practice_enabled: practice });
  if (signedIn) {
    await mock('/notifications/unread-count', { total: 120, by_category: {}, as_of: '2026-12-30T00:00:00Z' });
    // Once per tab: a full page load after signing out must not restore the session.
    // Init scripts also run in frames, so only the app's own top-level page gets it.
    await page.addInitScript(({ auth, origin }) => {
      if (window.top !== window || window.location.origin !== origin) return;
      if (window.sessionStorage.getItem('e2e_seeded')) return;
      window.sessionStorage.setItem('e2e_seeded', '1');
      window.sessionStorage.setItem('ps_token', auth);
    }, { auth: JSON.stringify(registeredUser()), origin: new URL(baseURL).origin });
  }
}

/**
 * The suite runs without Clerk, so its signed-out buttons never render. This
 * offline double reports a loaded, signed-out Clerk and records which dialog
 * was requested. It is set before the app starts; no Clerk script is served.
 */
async function installSignedOutClerk(page: Page, baseURL: string) {
  await page.route('https://clerk.invalid/**', (route) => route.abort());
  await page.addInitScript((origin) => {
    if (window.top !== window || window.location.origin !== origin) return;
    const calls: Array<[string, string | undefined]> = [];
    const resources = { client: { sessions: [], activeSessions: [], lastActiveSessionId: null }, session: null, user: null, organization: null };
    const noop = () => {};
    Object.assign(window, {
      __authCalls: calls,
      __internal_ClerkUICtor: noop,
      Clerk: {
        ...resources,
        __internal_lastEmittedResources: resources,
        loaded: true,
        version: '6.0.0',
        isStandardBrowser: true,
        load: async () => {},
        signOut: async () => {},
        addListener(listener: (value: typeof resources) => void) {
          queueMicrotask(() => listener(resources));
          return noop;
        },
        on(event: string, handler: (status: string) => void, options?: { notify?: boolean }) {
          if (event === 'status' && options?.notify) handler('ready');
        },
        off: noop,
        openSignIn: (options?: { fallbackRedirectUrl?: string }) => calls.push(['sign-in', options?.fallbackRedirectUrl]),
        openSignUp: (options?: { fallbackRedirectUrl?: string }) => calls.push(['sign-up', options?.fallbackRedirectUrl]),
        __internal_getOption: noop,
        __internal_updateProps: noop,
        __unstable__updateProps: noop,
        telemetry: { record: noop },
      },
    });
  }, new URL(baseURL).origin);
}

const phoneTrigger = (page: Page) => page.locator('button[aria-controls="header-mobile-menu"]');
const phoneMenu = (page: Page) => page.locator('#header-mobile-menu');
const tabs = (page: Page) => page.locator('header nav:visible a[href="/account/practice"]');

/** Waits for the state that decides the widest layout before anything is measured. */
async function openPage(page: Page, path: string, { signedIn, practice }: { signedIn: boolean; practice: boolean }) {
  await page.goto(path);
  await expect(page.locator('header')).toBeVisible();
  if (signedIn) await expect(page.locator('header a[href="/account/notifications"]:visible')).toBeVisible();
  await expect(tabs(page)).toHaveCount(practice ? 1 : 0);
}

async function expectInside(control: Locator, width: number) {
  const box = (await control.boundingBox())!;
  const label = `${width}px: ${await control.innerText()} ${JSON.stringify(box)}`;
  expect(box.x, label).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, label).toBeLessThanOrEqual(width);
  return { box, label };
}

async function expectTouchTarget(control: Locator, width: number) {
  const { box, label } = await expectInside(control, width);
  expect(Math.round(box.width), label).toBeGreaterThanOrEqual(44);
  expect(Math.round(box.height), label).toBeGreaterThanOrEqual(44);
  // A trial tap fails when the bottom tabs or anything else would receive it.
  await control.tap({ trial: true });
}

for (const locale of LOCALES) {
  for (const state of [
    { name: 'guest', signedIn: false, practice: false },
    { name: 'signed-in', signedIn: true, practice: true },
  ]) {
    test(`${locale} ${state.name} phone navigation is reachable at every size`, async ({ page, baseURL }) => {
      await preparePage(page, baseURL!, locale, state);
      for (const path of [`/${locale}`, '/workspace']) {
        await page.setViewportSize(PHONES[0]);
        await openPage(page, path, state);
        for (const viewport of PHONES) {
          await page.setViewportSize(viewport);
          for (const control of await page.locator('header a:visible, header button:visible').all()) {
            await expectTouchTarget(control, viewport.width);
          }
          await phoneTrigger(page).tap();
          const entries = phoneMenu(page).locator('a, button');
          expect(await entries.count()).toBe(state.signedIn ? 13 : 8);
          for (const entry of await entries.all()) await expectTouchTarget(entry, viewport.width);
          await page.keyboard.press('Escape');
          await expect(phoneMenu(page)).toHaveCount(0);
          await expect(phoneTrigger(page)).toBeFocused();
        }
      }
    });
  }

  test(`${locale} guest can tap both sign-in and sign-up in the phone bar`, async ({ page, baseURL }) => {
    const state = { signedIn: false, practice: false };
    const [signInLabel, signUpLabel] = { zh: ['登录', '注册'], en: ['Sign in', 'Sign up'], ja: ['サインイン', '新規登録'] }[locale];
    await installSignedOutClerk(page, baseURL!);
    await preparePage(page, baseURL!, locale, state);
    for (const path of [`/${locale}`, '/workspace']) {
      await page.setViewportSize(PHONES[0]);
      await openPage(page, path, state);
      const signIn = page.locator('header').getByRole('button', { name: signInLabel, exact: true });
      const signUp = page.locator('header').getByRole('button', { name: signUpLabel, exact: true });
      for (const viewport of PHONES) {
        await page.setViewportSize(viewport);
        for (const button of [signIn, signUp]) {
          await expect(button).toHaveCount(1);
          await expect(button).toBeVisible();
          await expectTouchTarget(button, viewport.width);
        }
        await expectTouchTarget(phoneTrigger(page), viewport.width);
      }
      await signIn.tap();
      await signUp.tap();
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { __authCalls: unknown }).__authCalls))
        .toEqual([['sign-in', '/workspace'], ['sign-up', '/workspace']]);
    }
  });

  test(`${locale} signed-in tablet bar fits and keeps sign-out reachable`, async ({ page, baseURL }) => {
    const state = { signedIn: true, practice: true };
    await preparePage(page, baseURL!, locale, state);
    for (const path of [`/${locale}`, '/workspace']) {
      await page.setViewportSize(TABLETS[0]);
      await openPage(page, path, state);
      for (const viewport of TABLETS) {
        await page.setViewportSize(viewport);
        for (const control of await page.locator('header a:visible, header button:visible').all()) {
          await expectInside(control, viewport.width);
        }
        const overlap = await page.locator('header').evaluate((header) => {
          const right = (selector: string) => header.querySelector(selector)!.getBoundingClientRect();
          return right('nav').right - right('button').left;
        });
        expect(overlap, `${viewport.width}px: links run into the controls`).toBeLessThanOrEqual(0);

        const logoutLabel = { zh: '退出登录', en: 'Sign out', ja: 'サインアウト' }[locale];
        const trigger = page.locator('button[aria-controls="header-quick-links"]');
        await expectTouchTarget(trigger, viewport.width);
        await trigger.tap();
        const signOut = page.locator('header').getByRole('button', { name: logoutLabel });
        await expect(signOut).toHaveCount(1);
        await expectTouchTarget(signOut, viewport.width);
        await page.keyboard.press('Escape');
      }
    }
  });
}

test('quota and Lens Notes open in two taps, and tabbing out closes the menu', async ({ page, baseURL }) => {
  const state = { signedIn: false, practice: false };
  await page.setViewportSize(PHONES[0]);
  await preparePage(page, baseURL!, 'en', state);
  await openPage(page, '/workspace', state);

  await phoneTrigger(page).tap();
  await phoneMenu(page).locator('a[href="/account/usage"]').tap();
  await page.waitForURL(/\/account\/usage$/);
  await expect(phoneMenu(page)).toHaveCount(0);

  await phoneTrigger(page).tap();
  await phoneMenu(page).locator('a[href="/en/blog"]').tap();
  await page.waitForURL(/\/en\/blog$/);

  await phoneTrigger(page).tap();
  await phoneMenu(page).locator('button').last().focus();
  await page.keyboard.press('Tab');
  await expect(phoneMenu(page)).toHaveCount(0);
});

test('signing out from the phone menu clears private entries', async ({ page, baseURL }) => {
  const state = { signedIn: true, practice: true };
  await page.setViewportSize(PHONES[2]);
  await preparePage(page, baseURL!, 'en', state);
  await openPage(page, '/en', state);

  await phoneTrigger(page).tap();
  await phoneMenu(page).getByRole('button', { name: 'Sign out' }).tap();
  await page.waitForURL(/\/workspace$/);
  await phoneTrigger(page).tap();
  await expect(phoneMenu(page).locator('a[href="/account/reviews"]')).toHaveCount(0);
  await expect(phoneMenu(page).getByRole('button', { name: 'Sign out' })).toHaveCount(0);
});
