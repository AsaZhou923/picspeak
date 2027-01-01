import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

interface E2EFixture {
  registered_user: {
    access_token: string;
    token_type: string;
    user_id: string;
    plan: 'free' | 'pro';
  };
  gallery_review_id: string;
  gallery_score: number;
  expired_original_review_id: string;
  expected_fake_review_score: number;
}

const E2E_DIR = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_PHOTO_PATH = path.join(E2E_DIR, 'fixtures', 'sample-photo.jpg');

function loadFixture(): E2EFixture {
  const fixturePath = process.env.E2E_FIXTURE_FILE;
  if (!fixturePath || !fs.existsSync(fixturePath)) {
    throw new Error(
      `E2E_FIXTURE_FILE is missing or unreadable (${fixturePath ?? 'unset'}). Run scripts/run_e2e_smoke.mjs.`
    );
  }
  return JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as E2EFixture;
}

async function setEnglishLocaleCookie(page: Page, baseURL: string) {
  await page.context().addCookies([
    {
      name: 'picspeak-locale',
      value: 'en',
      url: baseURL,
    },
  ]);
}

async function waitForLoadedImage(page: Page, selector: string) {
  const img = page.locator(selector).first();
  await expect(img).toBeVisible();
  await expect
    .poll(async () =>
      img.evaluate((node) => {
        const image = node as HTMLImageElement;
        return image.complete && image.naturalWidth > 0;
      })
    )
    .toBe(true);
}

// A streamed SSR copy of the page can briefly sit in a hidden container outside
// <main>. Raw CSS locators match it too, so scope form controls to the live content.
const FILE_INPUT = '#main-content input[type="file"]';
const GENERATION_PROMPT = '#main-content #generation-prompt';

test.describe('PicSpeak main flows smoke suite', () => {
  test('guest uploads a photo, sees the waiting page, and lands on the scored critique result', async ({
    page,
    baseURL,
  }) => {
    const fixture = loadFixture();
    await setEnglishLocaleCookie(page, baseURL!);

    await page.goto('/workspace');
    await expect(page.getByRole('heading', { name: /Upload a Photo/i })).toBeVisible();

    await page.locator(FILE_INPUT).setInputFiles(SAMPLE_PHOTO_PATH);

    const submitButton = page.getByRole('button', { name: /Start Flash Critique/i });
    await expect(submitButton).toBeVisible();
    await submitButton.click();

    await page.waitForURL(/\/tasks\/tsk_/);
    await expect(page.locator('[role="progressbar"]')).toBeVisible();

    await page.waitForURL(/\/reviews\/rev_/);
    const expectedScore = fixture.expected_fake_review_score.toFixed(1);
    await expect(page.getByText(expectedScore, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Clean subject placement/i)).toBeVisible();
    await waitForLoadedImage(page, 'img[alt="Photo being reviewed"]');
  });

  test('guest quota exhaustion displays the sign-in and registration prompt', async ({
    page,
    baseURL,
  }) => {
    await setEnglishLocaleCookie(page, baseURL!);

    await page.goto('/workspace');
    await page.locator(FILE_INPUT).setInputFiles(SAMPLE_PHOTO_PATH);
    const submitButton = page.getByRole('button', { name: /Start Flash Critique/i });
    await expect(submitButton).toBeVisible();
    await submitButton.click();

    // Consume the guest daily quota (1/day) end to end.
    await page.waitForURL(/\/reviews\/rev_/);

    await page.goto('/workspace');
    await expect(page.getByText(/Quota exhausted/i).first()).toBeVisible();
    await expect(page.getByText(/Create a Free account or sign in/i).first()).toBeVisible();

    // Re-uploading and attempting another critique triggers the quota modal dialog.
    await page.locator(FILE_INPUT).setInputFiles(SAMPLE_PHOTO_PATH);
    await expect(submitButton).toBeVisible();
    await submitButton.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /Quota exhausted/i })).toBeVisible();
    await expect(dialog.getByText(/Create a Free account or sign in/i)).toBeVisible();
  });

  test('registered user submits image generation, waits, and sees the generated image', async ({
    page,
    baseURL,
  }) => {
    const fixture = loadFixture();
    await setEnglishLocaleCookie(page, baseURL!);

    await page.addInitScript((serializedAuth: string) => {
      window.sessionStorage.setItem('ps_token', serializedAuth);
    }, JSON.stringify(fixture.registered_user));

    await page.goto('/generate');
    const promptInput = page.locator(GENERATION_PROMPT);
    await expect(promptInput).toBeVisible();
    await promptInput.fill(
      'Minimalist early-morning street composition with warm side light and clear foreground depth'
    );

    const generateButton = page.getByRole('button', { name: /Generate image/i });
    await expect(generateButton).toBeEnabled();
    await generateButton.click();

    await page.waitForURL(/\/generation-tasks\//);
    await expect(page.locator('[role="progressbar"]')).toBeVisible();

    await page.waitForURL(/\/generations\/gen_/);
    await expect(page.getByRole('heading', { name: /Generation Result/i })).toBeVisible();
    await expect(page.getByText(/Minimalist early-morning street composition/i)).toBeVisible();
    await waitForLoadedImage(page, 'img[alt*="Minimalist early-morning street composition"]');
  });

  test('owner keeps reading a critique whose original photo has expired', async ({ page, baseURL }) => {
    const fixture = loadFixture();
    await setEnglishLocaleCookie(page, baseURL!);
    await page.addInitScript((serializedAuth: string) => {
      window.sessionStorage.setItem('ps_token', serializedAuth);
    }, JSON.stringify(fixture.registered_user));

    const feedbackResponse = page.waitForResponse((response) =>
      response.url().includes(`/reviews/${fixture.expired_original_review_id}/score-feedback`)
      && response.request().method() === 'GET'
    );
    await page.goto(`/reviews/${fixture.expired_original_review_id}`);
    expect((await feedbackResponse).status()).toBe(200);

    await expect(page.getByText('Feedback is unavailable for this critique.')).toBeVisible();
    await expect(page.getByText(/layered mountain ridgelines/i)).toBeVisible();
    await expect(page.getByText(/original file for this photo was removed/i)).toBeVisible();
    await expect(page.locator('#review-growth-loop-title, #review-reference-generator')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Download and print|Create share link|Share critique/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Upload Next' })).toHaveAttribute('href', '/workspace');
    await page.getByRole('link', { name: 'Print full critique' }).click();
    await expect(page.locator('article').filter({ hasText: /layered mountain ridgelines/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save Markdown' })).toBeVisible();
  });

  test('gallery list loads and opens a seeded public critique page', async ({ page, baseURL }) => {
    const fixture = loadFixture();
    await setEnglishLocaleCookie(page, baseURL!);

    await page.goto('/gallery');
    const seededCard = page.locator(`[data-review-id="${fixture.gallery_review_id}"]`);
    await expect(seededCard).toBeVisible();
    await expect(seededCard).toContainText(fixture.gallery_score.toFixed(1));
    await waitForLoadedImage(page, `[data-review-id="${fixture.gallery_review_id}"] img`);

    await seededCard.getByRole('link', { name: /Open critique/i }).first().click();

    await page.waitForURL(new RegExp(`/gallery/${fixture.gallery_review_id}(?:\\?|$)`));
    await expect(page.getByText(fixture.gallery_score.toFixed(1), { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/layered mountain ridgelines/i)).toBeVisible();
    await waitForLoadedImage(page, 'article figure img');
  });
});

test.describe('phone critique controls', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });

  test.beforeEach(async ({ page, baseURL }) => {
    await setEnglishLocaleCookie(page, baseURL!);
    await page.addInitScript(auth => sessionStorage.setItem('ps_token', auth), JSON.stringify(loadFixture().registered_user));
  });

  test('a tall photo never covers the controls and Back closes just the preview', async ({ page }) => {
    await page.route('**/photos/**', route => route.request().resourceType() === 'image'
      ? route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="680" height="1180"/>' })
      : route.continue());
    const path = `/reviews/${loadFixture().gallery_review_id}`;
    await page.goto(path);
    const photo = page.getByRole('button', { name: 'Click to view full size', exact: true });
    await expect(photo.locator('img')).toHaveJSProperty('naturalHeight', 1180);
    await expect(photo.locator('span').first()).toHaveCSS('opacity', '1');
    await expect(page.getByRole('button', { name: 'Copy', exact: true }).first()).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo({ top: 100, behavior: 'instant' }));
    await photo.tap();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const buttons = dialog.getByRole('button');
    await expect(buttons).toHaveCount(4);
    expect(await buttons.evaluateAll(controls => controls.every(el => {
      const r = el.getBoundingClientRect();
      return r.width >= 44 && r.height >= 44 && [2, 22, 42].every(x =>
        [2, 22, 42].every(y => el.contains(document.elementFromPoint(r.left + x, r.top + y))));
    }))).toBe(true);
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(path);
    expect(await page.evaluate(() => scrollY)).toBe(100);
    await page.goForward();
    await expect(dialog).toBeVisible();
    await page.reload();
    await expect(dialog).toBeVisible();
    const session = await page.context().newCDPSession(page);
    const pinch = (type: 'touchStart' | 'touchMove', spread: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [{ id: 0, x: 120 - spread, y: 210 }, { id: 1, x: 200 + spread, y: 280 }],
      });
    await pinch('touchStart', 0);
    await pinch('touchMove', 15);
    await pinch('touchMove', 55);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => dialog.locator('img').evaluate(img => img.style.transform)).not.toContain('scale(1)');
    await page.touchscreen.tap(286, 36);
    await expect(dialog).toHaveCount(0);
    await expect(photo).toBeVisible();
  });

  test('a failed visibility check for an expired original can be retried without creating a link', async ({ page, baseURL }) => {
    const reviewId = loadFixture().expired_original_review_id;
    let failed = true;
    await page.route(`**/reviews/${reviewId}/visibility`, route => failed ? route.fulfill({
      status: 500,
      json: { error: { code: 'INTERNAL_ERROR' } },
      headers: { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' },
    }) : route.continue());
    await page.goto(`/reviews/${reviewId}`);
    const retry = page.getByRole('button', { name: 'Reload status' });
    await expect(page.locator('#review-sharing [role=alert]')).toBeVisible();
    await expect(retry).toBeEnabled();
    failed = false;
    const response = page.waitForResponse(r => r.url().endsWith(`/reviews/${reviewId}/visibility`) && r.request().method() === 'GET');
    await retry.tap();
    expect((await response).status()).toBe(200);
    await expect(page.locator('#review-sharing button')).toHaveCount(0);
  });

  test('share action lands on link controls and shared tips retain their separate lines', async ({ page, browser, baseURL }) => {
    await page.goto(`/reviews/${loadFixture().gallery_review_id}`);
    await page.getByRole('button', { name: 'Share critique' }).tap();
    const links = page.getByRole('group', { name: 'Share link', exact: true });
    const create = links.getByRole('button', { name: 'Create share link' });
    await expect(create).toBeInViewport({ ratio: 1 });
    await expect.poll(() => create.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(512);
    await create.tap();
    const revoke = links.getByRole('button', { name: 'Disable share link' });
    await expect(revoke).toBeVisible();
    const visitor = await browser.newPage({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });
    try {
      const url = await links.getByRole('textbox').inputValue();
      await visitor.goto(new URL(url, baseURL).pathname);
      const tips = visitor.getByText(/Foreground: Step two meters/);
      await expect(tips).toHaveCSS('white-space', 'pre-line');
      expect(await tips.textContent()).toContain('\n2. Exposure');
      await visitor.locator('main button:has(img)').tap();
      await expect(visitor.getByRole('dialog')).toBeVisible();
      await visitor.goBack();
      await expect(visitor.getByRole('dialog')).toHaveCount(0);
      await expect(tips).toBeVisible();
    } finally {
      await visitor.close();
      await revoke.tap();
      await expect(create).toBeVisible();
    }
  });
});
