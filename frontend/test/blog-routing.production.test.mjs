import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLatestProductUpdateDate } from '../src/lib/updates-data.ts';
import { DEMO_REVIEW_ID } from '../src/lib/demo-review.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.join(TEST_DIR, '..');
const NEXT_BIN = path.join(FRONTEND_DIR, 'node_modules', 'next', 'dist', 'bin', 'next');
const ARTICLE_SLUG = 'five-photo-composition-checks';
const NEW_ARTICLE_SLUGS = [
  'compare-photo-retakes-real-improvement',
  'subject-background-separation-portrait-street',
  'read-your-first-ai-photo-critique',
  'exposure-sharpness-focus-checks',
  'night-low-light-photo-critique',
  'smartphone-photo-critique-guide',
  'wedding-photo-feedback-guide',
  'film-photo-critique-guide',
  'how-to-choose-your-best-shot',
];
const LOCALE_CASES = [
  { locale: 'zh', documentLang: 'zh-CN' },
  { locale: 'en', documentLang: 'en' },
  { locale: 'ja', documentLang: 'ja' },
];

let baseUrl;
let serverProcess;
let serverOutput = '';

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, 'localhost', () => {
      const address = server.address();
      assert.ok(address && typeof address === 'object');
      const { port } = address;
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null) {
      throw new Error(`next start exited early (${serverProcess.exitCode})\n${serverOutput}`);
    }

    try {
      const response = await fetch(`${baseUrl}/en/blog`, { redirect: 'manual' });
      if (response.status === 200) return;
      if (response.status >= 500) {
        const responseBody = await response.text();
        throw new Error(
          `next start returned ${response.status}\n${serverOutput}\n${responseBody.slice(0, 2_000)}`,
        );
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('next start returned')) {
        throw error;
      }
      // The socket is not ready yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  throw new Error(`Timed out waiting for next start\n${serverOutput}`);
}

function responseLocation(response) {
  const location = response.headers.get('location');
  assert.ok(location);
  return new URL(location, baseUrl);
}

function assertPrivateRedirect(response) {
  assert.equal(response.status, 307);
  const cacheControl = response.headers.get('cache-control') ?? '';
  assert.match(cacheControl, /\bprivate\b/);
  assert.match(cacheControl, /\bno-store\b/);
  assert.doesNotMatch(cacheControl, /\bpublic\b|\bs-maxage\b|\bstale-while-revalidate\b/);
  assert.match(response.headers.get('vary') ?? '', /(?:^|,\s*)Cookie(?:,|$)/i);
}

function metadataUrl(html, attribute, value) {
  const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `<(?:meta|link)[^>]+${attribute}="${escapedValue}"[^>]+(?:content|href)="([^"]+)"`,
    'i',
  );
  const match = html.match(pattern);
  assert.ok(match, `${value} metadata should exist`);
  return match[1].replaceAll('&amp;', '&');
}

function jsonLdObjects(html) {
  return [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
}

function documentTitle(html) {
  const match = html.match(/<title>([^<]+)<\/title>/i);
  assert.ok(match, 'document title should exist');
  return match[1].replaceAll('&amp;', '&').replaceAll('&#x27;', "'").trim();
}

function headingCount(html, level) {
  return [...html.matchAll(new RegExp(`<h${level}(?:\\s|>)`, 'gi'))].length;
}

before(async () => {
  assert.ok(existsSync(path.join(FRONTEND_DIR, '.next', 'BUILD_ID')), 'Run npm run build first');
  const port = await reservePort();
  baseUrl = `http://localhost:${port}`;
  serverProcess = spawn(
    process.execPath,
    [NEXT_BIN, 'start', '--hostname', 'localhost', '--port', String(port)],
    {
      cwd: FRONTEND_DIR,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NEXT_PUBLIC_API_URL:
          process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000',
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
          process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? 'pk_test_ZXhhbXBsZS5jb20k',
        CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY ?? 'sk_test_placeholder',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  serverProcess.stdout.on('data', (chunk) => {
    serverOutput += chunk.toString();
  });
  serverProcess.stderr.on('data', (chunk) => {
    serverOutput += chunk.toString();
  });
  await waitForServer();
});

after(async () => {
  if (!serverProcess || serverProcess.exitCode !== null) return;
  const exited = new Promise((resolve) => serverProcess.once('exit', resolve));
  serverProcess.kill('SIGTERM');
  await Promise.race([
    exited,
    new Promise((resolve) => setTimeout(resolve, 5_000)),
  ]);
  if (serverProcess.exitCode === null && serverProcess.signalCode === null) {
    serverProcess.kill('SIGKILL');
  }
});

test('fixed-language public pages are prerendered while negotiated and private pages remain dynamic', () => {
  const manifest = JSON.parse(
    readFileSync(path.join(FRONTEND_DIR, '.next', 'prerender-manifest.json'), 'utf8'),
  );

  for (const { locale } of LOCALE_CASES) {
    for (const suffix of ['', '/blog', `/blog/${ARTICLE_SLUG}`, '/updates']) {
      const pathname = `/${locale}${suffix}`;
      assert.ok(Object.hasOwn(manifest.routes, pathname), `${pathname} must have prerendered HTML`);
    }
  }

  for (const pathname of ['/', '/workspace', '/account/usage', '/account/notifications', '/gallery', '/retake', '/generate']) {
    assert.ok(!Object.hasOwn(manifest.routes, pathname), `${pathname} must retain request-time behavior`);
  }
  for (const pathname of Object.keys(manifest.routes)) {
    assert.doesNotMatch(pathname, /^\/(?:share|u|tasks|generation-tasks|generations|gallery)\//);
    assert.ok(
      !pathname.startsWith('/reviews/') || pathname === `/reviews/${DEMO_REVIEW_ID}`,
      `Private critique must not be prerendered: ${pathname}`,
    );
  }
});

for (const { locale, documentLang } of LOCALE_CASES) {
  test(`${locale} static pages keep the path language with conflicting cookies and request headers`, async () => {
    const conflictingLocale = locale === 'ja' ? 'zh' : 'ja';
    for (const suffix of ['', '/blog', `/blog/${ARTICLE_SLUG}`, '/updates']) {
      const pathname = `/${locale}${suffix}`;
      const responses = await Promise.all([
        fetch(`${baseUrl}${pathname}`, {
          headers: {
            cookie: `picspeak-locale=${conflictingLocale}`,
            'accept-language': conflictingLocale,
            'x-picspeak-locale': conflictingLocale,
          },
        }),
        fetch(`${baseUrl}${pathname}`, { headers: { 'accept-language': locale } }),
      ]);
      const html = [];
      for (const response of responses) {
        assert.equal(response.status, 200, pathname);
        assert.doesNotMatch(response.headers.get('cache-control') ?? '', /\bprivate\b|\bno-store\b/, pathname);
        const body = await response.text();
        assert.match(body, new RegExp(`<html[^>]+lang="${documentLang}"`), pathname);
        assert.equal(new URL(metadataUrl(body, 'rel', 'canonical'), baseUrl).pathname, pathname);
        html.push(body);
      }
      assert.equal(html[0], html[1], `${pathname} HTML must not depend on identity or language headers`);
    }
  });
}

test('unprefixed home keeps request language negotiation and private caching', async () => {
  for (const { locale, documentLang } of LOCALE_CASES) {
    const response = await fetch(`${baseUrl}/`, {
      headers: { cookie: `picspeak-locale=${locale}`, 'accept-language': 'en' },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control') ?? '', /\bprivate\b/);
    assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/);
    assert.doesNotMatch(response.headers.get('cache-control') ?? '', /\bpublic\b|\bs-maxage\b/);
    assert.match(await response.text(), new RegExp(`<html[^>]+lang="${documentLang}"`));
  }
});

test('unprefixed Blog aliases redirect privately and preserve the full query string', async () => {
  const indexResponse = await fetch(
    `${baseUrl}/blog?utm_source=review&tag=portrait&tag=light`,
    {
      headers: { cookie: 'picspeak-locale=zh' },
      redirect: 'manual',
    },
  );
  assertPrivateRedirect(indexResponse);
  const indexLocation = responseLocation(indexResponse);
  assert.equal(indexLocation.pathname, '/zh/blog');
  assert.equal(indexLocation.search, '?utm_source=review&tag=portrait&tag=light');

  const articleResponse = await fetch(`${baseUrl}/blog/${ARTICLE_SLUG}?ref=history`, {
    headers: { cookie: 'picspeak-locale=ja' },
    redirect: 'manual',
  });
  assertPrivateRedirect(articleResponse);
  const articleLocation = responseLocation(articleResponse);
  assert.equal(articleLocation.pathname, `/ja/blog/${ARTICLE_SLUG}`);
  assert.equal(articleLocation.search, '?ref=history');

  const legacyImageResponse = await fetch(
    `${baseUrl}/blog/${ARTICLE_SLUG}/opengraph-image?source=legacy`,
    {
      headers: { cookie: 'picspeak-locale=zh' },
      redirect: 'manual',
    },
  );
  assertPrivateRedirect(legacyImageResponse);
  const legacyImageLocation = responseLocation(legacyImageResponse);
  assert.equal(
    legacyImageLocation.pathname,
    `/zh/blog/${ARTICLE_SLUG}/opengraph-image`,
  );
  assert.equal(legacyImageLocation.search, '?source=legacy');
});

test('forged headers and invalid locale cookies fall back to English', async () => {
  const forgedHeaderResponse = await fetch(`${baseUrl}/blog`, {
    headers: { 'x-picspeak-locale': 'ja' },
    redirect: 'manual',
  });
  assertPrivateRedirect(forgedHeaderResponse);
  assert.equal(responseLocation(forgedHeaderResponse).pathname, '/en/blog');

  const invalidCookieResponse = await fetch(`${baseUrl}/blog/${ARTICLE_SLUG}`, {
    headers: {
      cookie: 'picspeak-locale=zh-CN',
      'x-picspeak-locale': 'zh',
    },
    redirect: 'manual',
  });
  assertPrivateRedirect(invalidCookieResponse);
  assert.equal(
    responseLocation(invalidCookieResponse).pathname,
    `/en/blog/${ARTICLE_SLUG}`,
  );

  const unrelatedResponse = await fetch(`${baseUrl}/blogger`, { redirect: 'manual' });
  assert.notEqual(unrelatedResponse.status, 307);
  assert.equal(unrelatedResponse.headers.get('location'), null);
});

test('locale-prefixed articles own document language, canonical, and social images', async () => {
  for (const { locale, documentLang } of LOCALE_CASES) {
    const response = await fetch(`${baseUrl}/${locale}/blog/${ARTICLE_SLUG}`, {
      headers: {
        cookie: `picspeak-locale=${locale === 'en' ? 'zh' : 'en'}`,
        'x-picspeak-locale': locale === 'ja' ? 'zh' : 'ja',
      },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control') ?? '', /\bpublic\b/);
    assert.match(response.headers.get('cache-control') ?? '', /\bs-maxage=3600\b/);
    const html = await response.text();
    assert.match(html, new RegExp(`<html[^>]+lang="${documentLang}"`));

    const canonical = new URL(metadataUrl(html, 'rel', 'canonical'), baseUrl);
    const ogImage = new URL(metadataUrl(html, 'property', 'og:image'), baseUrl);
    const twitterImage = new URL(metadataUrl(html, 'name', 'twitter:image'), baseUrl);
    const expectedArticlePath = `/${locale}/blog/${ARTICLE_SLUG}`;
    const expectedImagePath = `${expectedArticlePath}/opengraph-image`;

    assert.equal(canonical.pathname, expectedArticlePath);
    assert.equal(ogImage.pathname, expectedImagePath);
    assert.equal(twitterImage.pathname, expectedImagePath);

    const imageResponse = await fetch(ogImage);
    assert.equal(imageResponse.status, 200);
    assert.match(imageResponse.headers.get('content-type') ?? '', /^image\/png\b/);
    assert.ok((await imageResponse.arrayBuffer()).byteLength > 1_000);
  }
});

test('new articles render at every locale-pinned canonical URL', async () => {
  for (const { locale } of LOCALE_CASES) {
    for (const slug of NEW_ARTICLE_SLUGS) {
      const expectedPath = `/${locale}/blog/${slug}`;
      const response = await fetch(`${baseUrl}${expectedPath}`);
      assert.equal(response.status, 200);
      const html = await response.text();
      const canonical = new URL(metadataUrl(html, 'rel', 'canonical'), baseUrl);

      assert.equal(canonical.pathname, expectedPath);
      assert.equal(headingCount(html, 1), 1);
    }
  }
});

test('regular sitemap excludes Blog aliases and uses each locale latest update date', async () => {
  const response = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(response.status, 200);
  const xml = await response.text();
  const siteOrigin = 'https://www.picspeak.art';

  assert.doesNotMatch(xml, new RegExp(`<loc>${siteOrigin}/blog(?:/|<)`));
  assert.doesNotMatch(xml, /<loc>[^<]*\/affiliate<\/loc>/);
  for (const pathname of ['/updates', '/zh/updates', '/en/updates', '/ja/updates']) {
    const locale = pathname === '/updates' ? 'en' : pathname.split('/')[1];
    const latestDate = getLatestProductUpdateDate(locale);
    const urlBlock = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
      .find((match) => match[1].includes(`<loc>${siteOrigin}${pathname}</loc>`));
    assert.ok(urlBlock, `Missing sitemap entry for ${pathname}`);
    assert.ok(urlBlock[1].includes(`<lastmod>${latestDate}`), pathname);
  }
  for (const { locale } of LOCALE_CASES) {
    for (const slug of NEW_ARTICLE_SLUGS) {
      assert.match(xml, new RegExp(`<loc>${siteOrigin}/${locale}/blog/${slug}<\\/loc>`));
    }
  }
});

test('home schema is server-rendered while article schema stays page-specific', async () => {
  const homeResponse = await fetch(`${baseUrl}/en`);
  assert.equal(homeResponse.status, 200);
  assert.match(homeResponse.headers.get('cache-control') ?? '', /\bpublic\b/);
  assert.match(homeResponse.headers.get('cache-control') ?? '', /\bs-maxage=3600\b/);
  const homeSchemas = jsonLdObjects(await homeResponse.text());
  const homeTypes = homeSchemas.map((schema) => schema['@type']);

  for (const expectedType of [
    'Organization',
    'SoftwareApplication',
    'WebSite',
    'Person',
    'SoftwareSourceCode',
    'FAQPage',
    'BreadcrumbList',
  ]) {
    assert.ok(homeTypes.includes(expectedType), `${expectedType} should be present on /en`);
  }

  const organization = homeSchemas.find((schema) => schema['@type'] === 'Organization');
  assert.equal(organization?.['@id'], 'https://www.picspeak.art/#organization');

  const articleResponse = await fetch(`${baseUrl}/en/blog/${ARTICLE_SLUG}`);
  assert.equal(articleResponse.status, 200);
  const articleSchemas = jsonLdObjects(await articleResponse.text());
  const articleTypes = articleSchemas.map((schema) => schema['@type']);
  const article = articleSchemas.find((schema) => schema['@type'] === 'BlogPosting');

  assert.ok(articleTypes.includes('BlogPosting'));
  assert.ok(articleTypes.includes('BreadcrumbList'));
  assert.ok(!articleTypes.includes('FAQPage'));
  assert.ok(Array.isArray(article?.citation));
  assert.ok(article.citation.length >= 2);
});

test('public collection and trust routes emit page-owned JSON-LD', async () => {
  const cases = [
    { path: '/en/updates', types: ['CollectionPage', 'BreadcrumbList'] },
    { path: '/privacy', types: ['WebPage', 'BreadcrumbList'] },
    { path: '/editorial-policy', types: ['WebPage', 'BreadcrumbList'] },
    { path: '/generate/prompts', types: ['CollectionPage', 'BreadcrumbList'] },
  ];

  for (const entry of cases) {
    const response = await fetch(`${baseUrl}${entry.path}`);
    assert.equal(response.status, 200, entry.path);
    assert.match(response.headers.get('cache-control') ?? '', /\bpublic\b/, entry.path);
    const types = jsonLdObjects(await response.text()).map((schema) => schema['@type']);
    for (const expectedType of entry.types) {
      assert.ok(types.includes(expectedType), `${entry.path} should contain ${expectedType}`);
    }
  }
});

test('invalid locale-shaped paths are real 404s and discovery assets stay canonical', async () => {
  for (const pathName of [
    '/sitemap_index.xml',
    '/definitely-not-a-real-route',
    '/en/blog/definitely-not-a-real-post',
    '/generate/prompts/definitely-not-a-real-prompt',
    '/privacy/definitely-not-a-real-child',
  ]) {
    const response = await fetch(`${baseUrl}${pathName}`);
    assert.equal(response.status, 404, pathName);
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/i, pathName);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/i, pathName);
  }

  const robotsResponse = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robotsResponse.status, 200);
  const robotsText = await robotsResponse.text();
  assert.doesNotMatch(robotsText, /Crawl-delay:/i);
  assert.match(robotsText, /User-Agent: OAI-SearchBot/);
  assert.match(robotsText, /Sitemap: https:\/\/www\.picspeak\.art\/sitemap\.xml/);

  const sitemapResponse = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemapResponse.status, 200);
  const sitemapXml = await sitemapResponse.text();
  assert.doesNotMatch(sitemapXml, /<loc>https:\/\/www\.picspeak\.art<\/loc>/);
  assert.match(sitemapXml, /<loc>https:\/\/www\.picspeak\.art\/editorial-policy<\/loc>/);
});

test('localized 404 pages retain the mobile viewport and locale-specific home recovery', async () => {
  for (const { locale, documentLang } of LOCALE_CASES) {
    for (const pathName of [
      '/definitely-not-a-real-route',
      `/${locale}/blog/definitely-not-a-real-post`,
      '/generate/prompts/definitely-not-a-real-prompt',
    ]) {
      const response = await fetch(`${baseUrl}${pathName}`, {
        headers: { cookie: `picspeak-locale=${locale}` },
      });
      assert.equal(response.status, 404, `${locale}: ${pathName}`);
      const html = await response.text();
      assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1"\s*\/?>/i);
      assert.match(html, new RegExp(`<html[^>]+lang="${documentLang}"`));
      assert.match(html, new RegExp(`href="/${locale}"`));
    }
  }
});

test('legacy affiliate bookmarks show localized help without a signup link', async () => {
  for (const [locale, notice] of [
    ['en', 'This page no longer accepts new affiliate applications.'],
    ['zh', '此页面已停止接受新的推广申请。'],
    ['ja', 'このページでの新規申し込みの受付は終了しました。'],
  ]) {
    const response = await fetch(`${baseUrl}/affiliate`, {
      headers: { cookie: `picspeak-locale=${locale}` },
    });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<meta name="robots" content="noindex/);
    assert.ok(html.includes(notice), locale);
    assert.match(html, /href="mailto:/);
    assert.doesNotMatch(html, /lemonsqueezy\.com\/affiliates|href="\/affiliate"/i);
  }
});

test('search-result titles stay unique, concise, and free of duplicated brand suffixes', async () => {
  const paths = [
    '/en',
    '/affiliate',
    '/gallery',
    '/editorial-policy',
    '/author/asa-zhou',
    '/en/blog/ai-photo-critique-daily-practice',
    '/generate/prompts/photo-old-delhi-storefront',
    `/reviews/${DEMO_REVIEW_ID}`,
  ];
  const titles = [];

  for (const pathName of paths) {
    const response = await fetch(`${baseUrl}${pathName}`);
    assert.equal(response.status, 200, pathName);
    const title = documentTitle(await response.text());
    assert.ok(title.length <= 65, `${pathName} title is too long: ${title.length}`);
    assert.doesNotMatch(title, /PicSpeak\s*[|—·]\s*PicSpeak/i, pathName);
    titles.push(title);
  }

  assert.equal(new Set(titles).size, titles.length);
});

test('indexable interactive pages avoid cookie-unsafe shared caching', async () => {
  const generateResponse = await fetch(`${baseUrl}/generate`, {
    headers: { cookie: 'picspeak-locale=zh' },
  });
  assert.equal(generateResponse.status, 200);
  assert.doesNotMatch(generateResponse.headers.get('cache-control') ?? '', /\bs-maxage=/);
  const generateHtml = await generateResponse.text();
  assert.match(generateHtml, /<html[^>]+lang="zh-CN"/i);
  assert.equal(headingCount(generateHtml, 1), 1);

  const retakeResponse = await fetch(`${baseUrl}/retake`, {
    headers: { cookie: 'picspeak-locale=ja' },
  });
  assert.equal(retakeResponse.status, 200);
  assert.doesNotMatch(retakeResponse.headers.get('cache-control') ?? '', /\bs-maxage=/);
  const retakeHtml = await retakeResponse.text();
  assert.match(retakeHtml, /<html[^>]+lang="ja"/i);
  assert.equal(headingCount(retakeHtml, 1), 1);
  assert.match(metadataUrl(retakeHtml, 'name', 'robots'), /index, follow/i);
  assert.equal(new URL(metadataUrl(retakeHtml, 'rel', 'canonical'), baseUrl).pathname, '/retake');
  const retakeTypes = jsonLdObjects(retakeHtml).map((schema) => schema['@type']);
  for (const expectedType of ['WebPage', 'SoftwareApplication', 'BreadcrumbList']) {
    assert.ok(retakeTypes.includes(expectedType), `/retake should contain ${expectedType}`);
  }

  const demoResponse = await fetch(`${baseUrl}/reviews/${DEMO_REVIEW_ID}`);
  assert.equal(demoResponse.status, 200);
  assert.match(demoResponse.headers.get('cache-control') ?? '', /\bs-maxage=3600\b/);
  const demoHtml = await demoResponse.text();
  assert.equal(headingCount(demoHtml, 1), 1);
  assert.match(demoHtml, /Scores, Evidence, and Retake Guidance/);
});

test('legacy public demo URLs redirect permanently to the single canonical example', async () => {
  const response = await fetch(`${baseUrl}/reviews/rev_35e0951d0df94a1e`, { redirect: 'manual' });

  assert.equal(response.status, 308);
  assert.equal(new URL(response.headers.get('location'), baseUrl).pathname, `/reviews/${DEMO_REVIEW_ID}`);
});

test('AI discovery text remains crawlable while canonical HTML owns search indexing', async () => {
  const markdownResponse = await fetch(`${baseUrl}/ai-content/home.md`);
  assert.equal(markdownResponse.status, 200);
  assert.match(markdownResponse.headers.get('content-type') ?? '', /^text\/markdown/i);
  assert.match(markdownResponse.headers.get('x-robots-tag') ?? '', /noindex, follow/i);
  assert.match(markdownResponse.headers.get('link') ?? '', /<https:\/\/www\.picspeak\.art\/en>; rel="canonical"/);

  for (const pathName of ['/llms.txt', '/.well-known/llms.txt']) {
    const response = await fetch(`${baseUrl}${pathName}`);
    assert.equal(response.status, 200, pathName);
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex, follow/i, pathName);
  }
});

test('production HTML preserves font CSS variables, marks DM Sans for preload, and serves self-hosted fonts', async () => {
  const response = await fetch(`${baseUrl}/en`);
  assert.equal(response.status, 200);
  const html = await response.text();

  // No external Google Fonts URLs appear in HTML or bundled CSS, and <html> carries
  // next/font/local variable classes.
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/i);
  assert.match(html, /<html[^>]+class="[^"]*__variable_[^"]+"/i);

  const stylesheetPaths = [
    ...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/_next\/static\/css\/[^"]+\.css)"/gi),
  ].map((match) => match[1]);
  assert.ok(stylesheetPaths.length > 0, 'Expected production stylesheet link in /en HTML');

  let combinedCss = '';
  for (const cssPath of stylesheetPaths) {
    const cssResponse = await fetch(`${baseUrl}${cssPath}`);
    assert.equal(cssResponse.status, 200, cssPath);
    combinedCss += await cssResponse.text();
  }

  for (const variableName of [
    '--font-serif-sc',
    '--font-serif-jp',
    '--font-sans-latin',
    '--font-mono-latin',
    '--font-display',
    '--font-body',
    '--font-mono',
  ]) {
    assert.ok(combinedCss.includes(variableName), `Expected ${variableName} in production CSS`);
  }
  assert.doesNotMatch(combinedCss, /fonts\.googleapis\.com|fonts\.gstatic\.com/i);

  // DM Sans must be emitted with Next.js's preload (`.p`) and size-adjust (`-s`) suffix.
  const preloadedLatinMatch = combinedCss.match(/\/_next\/static\/media\/[^'")\s]+-s\.p\.woff2/);
  assert.ok(preloadedLatinMatch, 'Expected preloaded DM Sans -s.p.woff2 in production CSS');

  // The media hash differs between platforms, so take the expected preload from this build's
  // font manifest. Next.js may deliver it as an HTTP Link header or a <link rel="preload"> tag.
  const fontManifest = JSON.parse(
    readFileSync(path.join(FRONTEND_DIR, '.next', 'server', 'next-font-manifest.json'), 'utf8'),
  );
  const fontEntries = Object.values(fontManifest.app ?? {});
  // Local Windows builds can emit an empty app font manifest, so Next.js sends no preload there.
  if (fontEntries.length || process.platform !== 'win32') {
    const expectedPreload = preloadedLatinMatch[0];
    assert.ok(
      fontEntries.some((files) => files.includes(expectedPreload.slice('/_next/'.length))),
      'Expected the rendered DM Sans preload in the App Router font manifest',
    );
    const linkHeader = response.headers.get('link') ?? '';
    const preloadTags = html.match(/<link[^>]+rel="preload"[^>]*>/gi) ?? [];
    const isPreloaded = (value) =>
      value.includes(`<${expectedPreload}>`) && /rel=preload/.test(value) && /as="font"/.test(value);
    assert.ok(
      linkHeader.split(/,\s*(?=<)/).some(isPreloaded) ||
        preloadTags.some((tag) => tag.includes(`href="${expectedPreload}"`) && /as="font"/.test(tag)),
      `Expected /en Link header or HTML to preload ${expectedPreload}`,
    );
  }

  const latinResponse = await fetch(`${baseUrl}${preloadedLatinMatch[0]}`);
  assert.equal(latinResponse.status, 200);
  assert.match(latinResponse.headers.get('cache-control') ?? '', /immutable/i);
  assert.equal(Buffer.from(await latinResponse.arrayBuffer()).toString('ascii', 0, 4), 'wOF2');

  const cjkSliceMatch = combinedCss.match(/\/fonts\/noto-serif-sc\/v\d+\/[^'")\s]+\.woff2/);
  assert.ok(cjkSliceMatch, 'Expected self-hosted Noto Serif SC slice URL in production CSS');
  const sliceResponse = await fetch(`${baseUrl}${cjkSliceMatch[0]}`);
  assert.equal(sliceResponse.status, 200);
  assert.match(sliceResponse.headers.get('cache-control') ?? '', /immutable/i);
  const bytes = Buffer.from(await sliceResponse.arrayBuffer());
  assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');

  // Extended Latin & Cyrillic subsets for DM Sans and JetBrains Mono are served immutably.
  for (const pattern of [
    /\/fonts\/dm-sans\/v\d+\/latin-ext-[^'")\s]+\.woff2/,
    /\/fonts\/jetbrains-mono\/v\d+\/latin-ext-[^'")\s]+\.woff2/,
    /\/fonts\/jetbrains-mono\/v\d+\/cyrillic-[^'")\s]+\.woff2/,
  ]) {
    const extMatch = combinedCss.match(pattern);
    assert.ok(extMatch, `Expected extended font URL matching ${pattern} in production CSS`);
    const extResponse = await fetch(`${baseUrl}${extMatch[0]}`);
    assert.equal(extResponse.status, 200, extMatch[0]);
    assert.match(extResponse.headers.get('cache-control') ?? '', /immutable/i, extMatch[0]);
    assert.equal(
      Buffer.from(await extResponse.arrayBuffer()).toString('ascii', 0, 4),
      'wOF2',
      extMatch[0],
    );
  }

  // Public font OFL license texts are accessible, while arbitrary .txt files under /fonts/ still 404.
  for (const licensePath of [
    '/fonts/dm-sans/OFL.txt',
    '/fonts/jetbrains-mono/OFL.txt',
    '/fonts/noto-serif-sc/OFL.txt',
    '/fonts/noto-serif-jp/OFL.txt',
  ]) {
    const licenseResponse = await fetch(`${baseUrl}${licensePath}`);
    assert.equal(licenseResponse.status, 200, licensePath);
    assert.match(await licenseResponse.text(), /SIL OPEN FONT LICENSE/, licensePath);
  }

  for (const disallowedPath of ['/fonts/noto-serif-sc/not-a-license.txt', '/fonts/unknown/OFL.txt']) {
    const disallowedResponse = await fetch(`${baseUrl}${disallowedPath}`);
    assert.equal(disallowedResponse.status, 404, disallowedPath);
  }
});
