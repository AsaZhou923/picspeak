import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';

const sample = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-photo.jpg');
test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });

async function expectUncovered(target: Locator) {
  await expect(target).toBeVisible();
  await expect.poll(() => target.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 56 && rect.bottom <= innerHeight - 56
      && element.scrollWidth <= element.clientWidth
      && element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
  })).toBe(true);
}

async function openUploader(page: Page, baseURL: string) {
  await page.context().addCookies([{ name: 'picspeak-locale', value: 'zh', url: baseURL }]);
  await page.goto('/workspace');
  await expect(page.getByText('点按选择照片', { exact: true })).toBeVisible();
  return page.locator('#main-content input[type=file]');
}

test('the home upload action fits above the tabs before scrolling in each locale', async ({ page }) => {
  for (const locale of ['en', 'ja', 'zh']) {
    await page.goto('/' + locale);
    const cta = page.locator('main a[href="/workspace"]:visible').first();
    await expect(cta).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expectUncovered(cta);
    expect(await cta.evaluate(el => Array.from(el.parentElement!.children)
      .every(child => child.getBoundingClientRect().right <= innerWidth && child.scrollWidth <= child.clientWidth))).toBe(true);
  }
});

test('file errors stay visible and an unreadable photo can be replaced in one tap', async ({ page, baseURL }) => {
  const input = await openUploader(page, baseURL!);
  const alert = page.locator('main [role=alert]').filter({ hasText: /不支持的格式|文件过大|无法读取这张照片/ });
  await input.setInputFiles({ name: 'test.heic', mimeType: 'image/heic', buffer: Buffer.from('unsupported') });
  await expect(alert).toContainText('不支持的格式');
  await expectUncovered(alert);
  await input.setInputFiles({ name: 'large.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(20 * 1024 * 1024 + 1) });
  await expect(alert).toContainText('文件过大');
  await expectUncovered(alert);
  await input.setInputFiles({ name: 'bad.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(sample).subarray(0, 47) });
  await expect(alert).toContainText('无法读取这张照片');
  await expectUncovered(alert);
  await expect(page.getByRole('button', { name: '重新上传' })).toHaveCount(0);
  const id = page.locator('main code').filter({ hasText: /req_/ });
  await expectUncovered(id);
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '更换照片' }).tap();
  await (await picker).setFiles(sample);
  await expect(page.getByRole('button', { name: /开始 Flash 点评/ })).toBeEnabled();
  await expect(alert).toHaveCount(0);
});

test('an interrupted PUT retries the selected file without creating a critique', async ({ page, baseURL }) => {
  let puts = 0;
  let confirms = 0;
  let critiques = 0;
  const presigns: string[] = [];
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const pathname = new URL(request.url()).pathname;
    if (pathname === '/api/v1/uploads/presign') presigns.push(request.postDataJSON().sha256);
    if (pathname === '/api/v1/photos') confirms++;
    if (pathname === '/api/v1/reviews') critiques++;
  });
  await page.route('**/*', route => {
    if (route.request().method() === 'PUT' && ++puts === 1) return route.abort('internetdisconnected');
    return route.continue();
  });
  const input = await openUploader(page, baseURL!);
  await input.setInputFiles(sample);
  const retry = page.getByRole('button', { name: '重新上传' });
  await expectUncovered(retry);
  await expect(page.getByRole('button', { name: '更换照片' })).toBeVisible();
  await retry.tap();
  await expect(page.getByRole('button', { name: /开始 Flash 点评/ })).toBeEnabled();
  expect(presigns[0]).toBeTruthy();
  expect(presigns).toEqual([presigns[0], presigns[0]]);
  expect({ puts, confirms, critiques }).toEqual({ puts: 2, confirms: 1, critiques: 0 });
});
