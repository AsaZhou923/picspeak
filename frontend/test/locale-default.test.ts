import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_ROUTE_ROOTS,
  hasKnownAppPath,
  PUBLIC_BLOG_SLUGS,
  PUBLIC_PHOTO_CRITIQUE_TOPIC_SLUGS,
  PUBLIC_PROMPT_EXAMPLE_IDS,
} from '../src/lib/app-route-roots.ts';
import { getBlogSlugs } from '../src/lib/blog-data.ts';
import { GENERATION_PROMPT_EXAMPLES } from '../src/content/generation/prompt-examples.ts';
import { PHOTO_CRITIQUE_TOPICS } from '../src/content/topics/photo-critique-topics.ts';
import {
  getLocalizedBlogRedirectPath,
  isSupportedLocale,
  localeFromAcceptLanguage,
  localeFromLanguagePreferences,
  localeFromPathname,
  normalizeLocale,
  resolveRequestLocale,
} from '../src/lib/locale.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));

test('unknown or missing locales normalize to English by default', () => {
  assert.equal(normalizeLocale(''), 'en');
  assert.equal(normalizeLocale('fr'), 'en');
});

test('explicit supported locale codes are preserved', () => {
  assert.equal(normalizeLocale('zh'), 'zh');
  assert.equal(normalizeLocale('en'), 'en');
  assert.equal(normalizeLocale('ja'), 'ja');
  assert.equal(normalizeLocale('zh-CN'), 'zh');
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('ja-JP'), 'ja');
});

test('first-visit browser language negotiation ignores unsupported languages', () => {
  assert.equal(localeFromLanguagePreferences(['fr-FR', 'ja-JP', 'en-US']), 'ja');
  assert.equal(localeFromLanguagePreferences(['zh-Hant-TW', 'en-US']), 'zh');
  assert.equal(localeFromLanguagePreferences(['en-GB', 'ja-JP']), 'en');
  assert.equal(localeFromLanguagePreferences(['fr-FR', 'de-DE']), null);
  assert.equal(localeFromLanguagePreferences([]), null);
});

test('Accept-Language negotiation respects q order and skips unsupported tags', () => {
  assert.equal(localeFromAcceptLanguage('fr-FR;q=1, ja-JP;q=0.9, en-US;q=0.8'), 'ja');
  assert.equal(localeFromAcceptLanguage('fr-FR;q=1, de-DE;q=0.9'), null);
  assert.equal(localeFromAcceptLanguage('zh-CN;q=0.4, en-US;q=0.9'), 'en');
});

test('request locale resolution only trusts exact path and cookie values', () => {
  for (const locale of ['zh', 'en', 'ja']) {
    assert.equal(isSupportedLocale(locale), true);
  }
  for (const locale of ['zh-CN', 'en-US', 'ja-JP', 'ZH', ' zh', 'fr', '']) {
    assert.equal(isSupportedLocale(locale), false);
  }

  assert.equal(localeFromPathname('/zh/blog'), 'zh');
  assert.equal(localeFromPathname('/zh-CN/blog'), null);
  assert.equal(resolveRequestLocale('/en/blog', 'zh'), 'en');
  assert.equal(resolveRequestLocale('/blog', 'ja'), 'ja');
  assert.equal(resolveRequestLocale('/blog', null, 'fr-FR;q=1,ja-JP;q=.9'), 'ja');
  assert.equal(resolveRequestLocale('/blog', 'zh-CN'), null);
  assert.equal(resolveRequestLocale('/blog', 'fr'), null);
});

test('unprefixed Blog aliases resolve to locale-pinned paths only', () => {
  assert.equal(getLocalizedBlogRedirectPath('/blog', 'zh'), '/zh/blog');
  assert.equal(
    getLocalizedBlogRedirectPath('/blog/five-photo-composition-checks', 'ja'),
    '/ja/blog/five-photo-composition-checks',
  );
  assert.equal(getLocalizedBlogRedirectPath('/blog/', 'en'), '/en/blog/');
  assert.equal(getLocalizedBlogRedirectPath('/blogger', 'zh'), null);
  assert.equal(getLocalizedBlogRedirectPath('/en/blog', 'zh'), null);
});

test('route-root guard rejects invalid locale-shaped paths without blocking app directories', () => {
  assert.equal(hasKnownAppPath('/sitemap_index.xml'), false);
  assert.equal(hasKnownAppPath('/definitely-not-a-real-route'), false);
  assert.equal(hasKnownAppPath('/en/blog/example'), false);
  assert.equal(hasKnownAppPath('/generate/prompts/example'), false);
  assert.equal(hasKnownAppPath('/privacy/example'), false);
  assert.equal(hasKnownAppPath('/gallery/rev_8424d4fbde054759'), true);
  assert.equal(hasKnownAppPath('/gallery/not-a-review'), false);
  assert.equal(hasKnownAppPath('/gallery/rev_8424d4fbde054759/extra'), false);
  assert.equal(hasKnownAppPath('/sitemap-gallery.xml'), true);
  assert.equal(hasKnownAppPath('/photo-critique/street'), true);
  assert.equal(hasKnownAppPath('/photo-critique'), false);
  assert.equal(hasKnownAppPath('/photo-critique/wedding'), false);
  assert.equal(hasKnownAppPath('/editorial-policy'), true);
  assert.equal(hasKnownAppPath('/_vercel/speed-insights/vitals'), true);
  assert.equal(hasKnownAppPath('/__clerk/v1/client'), true);

  const appDirectory = path.join(TEST_DIR, '..', 'src', 'app');
  function routeDirectories(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== '[locale]')
      .flatMap((entry) => entry.name.startsWith('(') && entry.name.endsWith(')')
        ? routeDirectories(path.join(directory, entry.name))
        : [entry.name]);
  }
  const topLevelRouteDirectories = routeDirectories(appDirectory);

  for (const routeRoot of topLevelRouteDirectories) {
    assert.ok(APP_ROUTE_ROOTS.has(routeRoot), `${routeRoot} must be allowed by the route-root guard`);
  }

  assert.deepEqual([...PUBLIC_BLOG_SLUGS], getBlogSlugs());
  assert.deepEqual(
    [...PUBLIC_PHOTO_CRITIQUE_TOPIC_SLUGS],
    PHOTO_CRITIQUE_TOPICS.map((topic) => topic.slug),
  );
  assert.deepEqual(
    [...PUBLIC_PROMPT_EXAMPLE_IDS],
    GENERATION_PROMPT_EXAMPLES.map((example) => example.id),
  );
});
