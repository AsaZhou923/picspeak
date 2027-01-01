import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type UpdateEntry = {
  id: string;
  date: string;
  title: string;
  summary: string;
  docPath: string;
  showPopup?: boolean;
  sections?: Array<{ title: string; items: string[] }>;
};

type DimDescriptions = Record<
  'zh' | 'en' | 'ja',
  Record<'default' | 'landscape' | 'portrait' | 'street' | 'still_life' | 'architecture', Record<'composition' | 'lighting' | 'color' | 'impact' | 'technical', string>>
>;

const LOCALES = ['zh', 'en', 'ja'] as const;
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(path.join(TEST_DIR, '..', relativePath), 'utf8')) as T;
}

test('shared update content stays aligned while the pricing announcement is Chinese-only', () => {
  const bundles = Object.fromEntries(
    LOCALES.map((locale) => [locale, readJson<UpdateEntry[]>(`src/content/updates/${locale}.json`)]),
  ) as Record<(typeof LOCALES)[number], UpdateEntry[]>;
  const canonicalIds = bundles.en.map((entry) => entry.id);
  const canonicalDates = bundles.en.map((entry) => entry.date);
  const chineseAnnouncementId = '2026-10-08-gpt6-sol-and-pro-pricing';

  assert.ok(canonicalIds.length > 0);

  for (const locale of LOCALES) {
    const announcement = bundles[locale].find((entry) => entry.id === chineseAnnouncementId);
    assert.equal(Boolean(announcement), locale === 'zh');
    const sharedEntries = bundles[locale].filter((entry) => entry.id !== chineseAnnouncementId);
    assert.deepEqual(
      sharedEntries.map((entry) => entry.id),
      canonicalIds,
    );
    assert.deepEqual(
      sharedEntries.map((entry) => entry.date),
      canonicalDates,
    );
    assert.deepEqual(
      sharedEntries.map((entry) => entry.showPopup),
      bundles.en.map((entry) => entry.id === '2026-10-09-gpt6-sol-review-rollout' ? locale === 'zh' : entry.showPopup),
    );

    for (const entry of bundles[locale]) {
      assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(entry.title);
      assert.ok(entry.summary);
      assert.ok(entry.docPath);
      if (entry.showPopup !== undefined) assert.equal(typeof entry.showPopup, 'boolean');
      for (const section of entry.sections ?? []) {
        assert.ok(section.title);
        assert.ok(section.items.length > 0);
      }
    }
  }
});

test('all locale update entries point to existing unified changelog anchors in newest-first order', () => {
  const changelog = readFileSync(
    path.join(TEST_DIR, '..', '..', 'docs', 'changelog', 'CHANGELOG.md'),
    'utf8',
  );

  for (const locale of LOCALES) {
    const entries = readJson<UpdateEntry[]>(`src/content/updates/${locale}.json`);
    for (const [index, entry] of entries.entries()) {
      const [docPath, anchor] = entry.docPath.split('#');

      assert.equal(docPath, 'docs/changelog/CHANGELOG.md');
      assert.ok(anchor);
      assert.ok(changelog.includes(`<a id="${anchor}"></a>`));

      if (index === 0) {
        assert.equal(anchor, entry.id);
      }

      if (index > 0) {
        assert.ok(entries[index - 1].date >= entry.date);
      }
    }
  }
});

test('current and historical update copy describes mode benefits without reasoning parameters', () => {
  const reasoningParameter = /\bxhigh\b|reasoning\.effort|\b(?:high|low|light) reasoning\b|(?:推理强度|推論強度)\s*(?:high|low|light)/i;
  for (const locale of LOCALES) {
    const entries = readJson<UpdateEntry[]>(`src/content/updates/${locale}.json`);
    for (const entry of entries) {
      const visibleCopy = [entry.title, entry.summary, ...(entry.sections ?? []).flatMap((section) => [section.title, ...section.items])].join('\n');
      assert.doesNotMatch(visibleCopy, reasoningParameter, `${locale}: ${entry.id}`);
    }
    const rollout = entries.find((entry) => entry.id === '2026-10-09-gpt6-sol-review-rollout');
    assert.ok(rollout);
    assert.match(rollout.summary, /Flash/);
    assert.match(rollout.summary, /Pro/);
    assert.match(rollout.summary, /GPT-6 Sol/);
    assert.match(rollout.summary, /GPT-6\.1 Sol/);
    const latest = entries[0];
    assert.equal(latest.id, '2027-01-01-review-sharing');
    assert.equal(entries.find(entry => entry.id === '2026-12-31-mobile-upload')?.showPopup, false);
    assert.equal(entries.find(entry => entry.id === '2026-12-30-review-recovery')?.showPopup, false);
    assert.equal(entries.find(entry => entry.id === '2026-12-30-mobile-navigation')?.showPopup, false);
    assert.equal(entries.find(entry => entry.id === '2026-12-26-checkout-recovery')?.showPopup, false);
    assert.equal(entries.find(entry => entry.id === '2026-12-25-expired-photo-critiques-stay-open')?.showPopup, false);
    assert.equal(entries.find(entry => entry.id === '2026-12-21-checkout-and-payment-status')?.showPopup, false);
    assert.doesNotMatch(latest.title + latest.summary, /准备中|尚未发布|upcoming|not yet released|準備中|まだ公開/i);
    assert.equal(latest.showPopup, false);
  }
});

test('Blog hardening release describes redirects without stale SSG claims', () => {
  const redirectWording = {
    en: /redirect/i,
    zh: /跳转/,
    ja: /リダイレクト/,
  } as const;
  const staleSsgClaim = /statically generated|\bSSG\b|静态生成|静的生成/i;

  for (const locale of LOCALES) {
    const entries = readJson<UpdateEntry[]>(`src/content/updates/${locale}.json`);
    const hardeningEntry = entries.find(
      (entry) => entry.id === '2026-07-31-blog-locale-routing-cache-hardening',
    );
    assert.ok(hardeningEntry);
    const hardeningCopy = [
      hardeningEntry.title,
      hardeningEntry.summary,
      ...(hardeningEntry.sections ?? []).flatMap((section) => [section.title, ...section.items]),
    ]
      .join('\n');

    assert.match(hardeningCopy, redirectWording[locale]);
    assert.doesNotMatch(hardeningCopy, staleSsgClaim);
  }
});

test('review dimension descriptions cover every locale, image type, and score dimension', () => {
  const descriptions = readJson<DimDescriptions>('src/content/review/dim-descriptions.json');
  const imageTypes = ['default', 'landscape', 'portrait', 'street', 'still_life', 'architecture'] as const;
  const dimensions = ['composition', 'lighting', 'color', 'impact', 'technical'] as const;

  for (const locale of LOCALES) {
    for (const imageType of imageTypes) {
      for (const dimension of dimensions) {
        assert.ok(descriptions[locale][imageType][dimension]);
      }
    }
  }
});
