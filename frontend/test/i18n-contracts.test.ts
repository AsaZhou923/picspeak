import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { enTranslations } from '../src/lib/i18n-en.ts';
import { zhTranslations } from '../src/lib/i18n-zh.ts';
import { jaTranslations } from '../src/lib/i18n-ja.ts';
import { localeFromAcceptLanguage, localeFromLanguagePreferences, resolveRequestLocale } from '../src/lib/locale.ts';
import { localizedErrorMessage } from '../src/lib/error-utils.ts';

const t = (key: keyof typeof enTranslations) => zhTranslations[key] ?? enTranslations[key] ?? key;

test('expired photo actions still offer printing and a fresh upload in every locale', () => {
  assert.match(enTranslations.review_expired_actions, /print.*upload/);
  assert.match(zhTranslations.review_expired_actions, /打印.*上传/);
  assert.match(jaTranslations.review_expired_actions, /印刷.*アップロード/);
});

test('home FAQ explains Gallery indexing and withdrawal in all three languages', () => {
  assert.match(enTranslations.faq_a5, /After Gallery approval.*search engines may index.*takes that page offline/);
  assert.match(zhTranslations.faq_a5, /长廊审核通过后.*搜索引擎可能收录.*移出长廊后.*下线/);
  assert.match(jaTranslations.faq_a5, /ギャラリーの審査に通ると.*検索エンジンに登録.*ギャラリーから外すと.*非公開/);
});

test('current plan copy agrees on one Guest critique daily and continued Pro use with a slower minute rate', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    assert.doesNotMatch(dictionary.hero_label, /GPT-/);
    assert.match(dictionary.plan_guest_quota, /1/);
    assert.match(dictionary.plan_guest_quota, /30/);
    assert.match(dictionary.faq_a3, /150/);
    assert.match(dictionary.quota_subhead, /150/);
    assert.match(dictionary.quota_modal_body, /60/);
    assert.match(dictionary.quota_modal_body, /15/);
    assert.doesNotMatch(dictionary.quota_modal_body, /\$3\.99|升级.*Pro|upgrade to Pro/i);
    assert.match(dictionary.plan_pro_feature, /历史.*原图|history and originals|全履歴と元写真/);
    assert.match(dictionary.usage_pro_soft_counter, /\{used\}.*\{limit\}/);
  }
  assert.match(enTranslations.quota_subhead, /2 per minute.*next UTC month.*no .*automatic extra charge/);
  assert.match(zhTranslations.quota_subhead, /每分钟最多 2 次.*下个 UTC 月.*不会自动加收/);
  assert.match(jaTranslations.quota_subhead, /次の UTC 月.*毎分2回.*自動の追加請求はありません/);
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    assert.equal(localizedErrorMessage((key) => dictionary[key], 'PRO_REVIEW_RATE_LIMITED'), dictionary.err_pro_review_rate_limit_body);
    assert.match(dictionary.usage_pro_soft_reached, /\{rate\}/);
  }
});

test('image credit copy separates monthly and purchased balances and explains quality restrictions', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    assert.notEqual(dictionary.usage_generation_credits_monthly_balance, dictionary.usage_generation_credits_purchased_balance);
    assert.match(dictionary.usage_credit_pack_body, /300/);
    assert.match(dictionary.usage_credit_pack_body, /Free/);
    assert.match(dictionary.usage_credit_pack_body, /High|高画質/);
  }
  assert.match(zhTranslations.usage_credit_pack_body, /300 credits/);
  assert.doesNotMatch(zhTranslations.usage_credit_pack_body, /300 张 AI 生图额度/);
});

test('billing errors and payment status use localized, provider-neutral copy', () => {
  const codes = {
    BILLING_CHECKOUT_UNAVAILABLE: 'usage_checkout_unavailable',
    BILLING_PURCHASES_PAUSED: 'err_billing_paused',
    BILLING_OFFER_UNAVAILABLE: 'err_billing_offer',
    BILLING_MAPPING_REQUIRED: 'err_billing_mapping',
    BILLING_PAYMENT_PENDING: 'err_billing_pending',
    BILLING_MANAGE_SUBSCRIPTION: 'err_billing_manage',
    BILLING_PORTAL_UNAVAILABLE: 'usage_manage_unavailable',
    ACTIVATION_CODE_REQUIRED: 'err_activation_invalid',
    ACTIVATION_CODE_INVALID: 'err_activation_invalid',
    ACTIVATION_CODE_NOT_FOUND: 'err_activation_invalid',
    ACTIVATION_CODE_DISABLED: 'err_activation_invalid',
    ACTIVATION_CODE_EXPIRED: 'err_activation_expired',
    ACTIVATION_CODE_ALREADY_REDEEMED: 'err_activation_used',
  } as const;
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    for (const [code, key] of Object.entries(codes)) {
      assert.equal(localizedErrorMessage((key) => dictionary[key], code), dictionary[key]);
    }
    assert.doesNotMatch([dictionary.usage_credit_pack_body, dictionary.usage_credit_pack_payment_hint].join(' '), /WeChat|Alipay|微信|支付宝/i);
    assert.doesNotMatch([dictionary.payment_success_label, dictionary.payment_success_pending_body,
      dictionary.payment_success_error].join(' '), /payment (?:is complete|success)|支付成功|支付已经完成|支払い完了|支払いは完了/i);
  }
});

test('translation dictionaries are explicit and do not inherit English with object spread', async () => {
  const [zhSource, jaSource] = await Promise.all([
    readFile(new URL('../src/lib/i18n-zh.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/lib/i18n-ja.ts', import.meta.url), 'utf8'),
  ]);

  assert.doesNotMatch(zhSource, /\.\.\.enTranslations/);
  assert.doesNotMatch(jaSource, /\.\.\.enTranslations/);
  assert.deepEqual(Object.keys(zhTranslations).sort(), Object.keys(enTranslations).sort());
  assert.deepEqual(Object.keys(jaTranslations).sort(), Object.keys(enTranslations).sort());
});

test('localized dictionaries preserve placeholders and only retain allowlisted shared product terms', () => {
  const placeholderSignature = (value: string) =>
    [...value.matchAll(/\{[^}]+\}/g)].map((match) => match[0]).sort().join('|');
  const allowedSharedValues = {
    zh: new Set([
      'filter_date_placeholder',
      'generation_examples_category_ui',
      'generation_summary_separator',
      'nav_generate_short',
      'plan_free_name',
      'plan_pro_name',
      'pro_offer_highlight',
      'review_exif_iso',
    ]),
    ja: new Set([
      'checkout_alipay',
      'checkout_wechat',
      'filter_date_placeholder',
      'generation_examples_category_ui',
      'generation_summary_separator',
      'nav_generate_short',
      'plan_free_name',
      'plan_pro_name',
      'pro_offer_highlight',
      'review_exif_iso',
    ]),
  } as const;

  for (const [locale, dictionary] of Object.entries({ zh: zhTranslations, ja: jaTranslations })) {
    for (const key of Object.keys(enTranslations) as Array<keyof typeof enTranslations>) {
      assert.equal(
        placeholderSignature(dictionary[key]),
        placeholderSignature(enTranslations[key]),
        `${locale}.${key} must preserve interpolation placeholders`,
      );

      if (dictionary[key].trim() && dictionary[key] === enTranslations[key]) {
        assert.ok(
          allowedSharedValues[locale as 'zh' | 'ja'].has(key),
          `${locale}.${key} unexpectedly retains English copy`,
        );
      }
    }
  }
});

test('Japanese UI copy does not contain known Simplified Chinese leakage', () => {
  assert.doesNotMatch(
    Object.values(jaTranslations).join('\n'),
    /见直|比较|结果|头像|额度|清単|レビュー也見る/,
  );
});

test('request locale resolves path, cookie, accept-language, and browser preference in order', () => {
  assert.equal(resolveRequestLocale('/ja/blog', 'zh', 'en-US,en;q=0.9'), 'ja');
  assert.equal(resolveRequestLocale('/gallery', 'zh', 'en-US,en;q=0.9'), 'zh');
  assert.equal(resolveRequestLocale('/gallery', null, 'ja-JP,zh;q=0.8,en;q=0.5'), 'ja');
  assert.equal(localeFromAcceptLanguage('fr-FR,zh-CN;q=0.8,en;q=0.7'), 'zh');
  assert.equal(localeFromLanguagePreferences(['fr-FR', 'ja-JP']), 'ja');
});

test('frontend error formatter maps stable backend codes to localized text instead of backend detail strings', () => {
  assert.equal(localizedErrorMessage(t, 'IMAGE_GENERATION_CREDITS_EXHAUSTED'), zhTranslations.err_generation_credits_exhausted_body);
  assert.equal(localizedErrorMessage(t, 'OPENAI_IMAGE_GENERATION_FAILED'), zhTranslations.err_generation_task_failed_body);
  assert.equal(localizedErrorMessage(t, 'UNAUTHORIZED'), zhTranslations.err_unauthorized_body);
  assert.equal(localizedErrorMessage(t, 'REVIEW_NOT_APPLICABLE'), zhTranslations.task_not_applicable_detail);
  assert.equal(localizedErrorMessage(t, 'UNMAPPED_CODE', 'fallback'), 'fallback');
});

test('removed review links and replay sources use the existing localized unavailable-content message', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    const translate = (key: keyof typeof enTranslations) => dictionary[key];
    assert.equal(localizedErrorMessage(translate, 'REVIEW_NOT_FOUND'), dictionary.err_not_found_body);
    assert.equal(localizedErrorMessage(translate, 'SOURCE_REVIEW_NOT_FOUND'), dictionary.err_not_found_body);
    assert.equal(localizedErrorMessage(translate, { code: 'REVIEW_NOT_FOUND' }, 'private backend detail'), dictionary.err_not_found_body);
  }
});

test('photography applicability messages use a dedicated outcome and new-photo action in every locale', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    for (const key of ['task_not_applicable_label', 'task_not_applicable_detail', 'task_not_applicable_no_charge', 'task_upload_photograph', 'practice_attempt_not_applicable'] as const) {
      assert.ok(dictionary[key].trim(), key);
    }
    const translate = (key: keyof typeof enTranslations) => dictionary[key];
    assert.equal(localizedErrorMessage(translate, 'REVIEW_NOT_APPLICABLE'), dictionary.task_not_applicable_detail);
    assert.notEqual(dictionary.task_not_applicable_label, dictionary.task_failed_label);
    assert.notEqual(dictionary.task_upload_photograph, dictionary.task_retry);
  }
});

test('terminal task failures use plain language and state that no allowance was used', () => {
  const internalQueueTerms = /dead[\s-]*letter|queue|死信|队列|デッドレター|キュー/i;
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    for (const key of ['task_failed_label', 'task_failed_detail', 'task_expired_label', 'task_expired_detail', 'task_dead_letter_label', 'task_dead_letter_detail', 'task_failed_no_charge', 'task_retrying_notice'] as const) {
      assert.ok(dictionary[key].trim(), key);
      assert.doesNotMatch(dictionary[key], internalQueueTerms, key);
    }
    assert.notEqual(dictionary.task_failed_no_charge, dictionary.task_not_applicable_no_charge);
  }
});

test('idempotency conflicts use request-neutral copy for generation and practice', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    const translate = (key: keyof typeof enTranslations) => dictionary[key];
    for (const code of ['IDEMPOTENCY_CONFLICT', 'PRACTICE_SESSION_DUPLICATE', 'PRACTICE_ATTEMPT_DUPLICATE_TASK']) {
      assert.equal(localizedErrorMessage(translate, code), dictionary.err_idempotency_conflict_body);
    }
    assert.doesNotMatch(dictionary.err_idempotency_conflict_body, /practice|练习|練習/i);
    assert.match(dictionary.err_idempotency_conflict_body, /new request|新请求|新しいリクエスト/);
  }
});

test('in-progress idempotent critiques use a retry message distinct from conflicting new requests', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    const translated = localizedErrorMessage((key) => dictionary[key], 'IDEMPOTENCY_IN_PROGRESS');
    assert.equal(translated, dictionary.err_idempotency_in_progress_body);
    assert.notEqual(translated, dictionary.err_idempotency_conflict_body);
    assert.doesNotMatch(translated, /new request|新请求|新しいリクエスト|upgrade|升级|アップグレード/i);
  }
});

test('score feedback labels are complete and preserve the direction of the AI score judgment', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    for (const key of ['score_feedback_accurate', 'score_feedback_too_high', 'score_feedback_too_low', 'score_feedback_score_changed', 'score_feedback_version_changed', 'score_feedback_private', 'score_feedback_withdrawing', 'score_feedback_withdraw_failed'] as const) {
      assert.ok(dictionary[key].trim(), key);
    }
    assert.notEqual(dictionary.score_feedback_too_high, dictionary.score_feedback_too_low);
  }
  assert.match(zhTranslations.score_feedback_hint, /AI 给分过高/);
  assert.match(zhTranslations.score_feedback_private, /不会直接调整/);
});

test('self-service deletion copy explains irreversibility, 24-hour file removal, and offline public links in every locale', async () => {
  const deleteKeys = [
    'delete_cancel',
    'delete_review_action',
    'delete_review_action_short',
    'delete_review_dialog_label',
    'delete_review_dialog_title',
    'delete_review_dialog_body',
    'delete_review_consequence_irreversible',
    'delete_review_consequence_original',
    'delete_review_consequence_public',
    'delete_review_confirm',
    'delete_review_busy',
    'delete_review_done',
    'delete_review_error',
    'delete_generation_action',
    'delete_generation_action_short',
    'delete_generation_dialog_label',
    'delete_generation_dialog_title',
    'delete_generation_dialog_body',
    'delete_generation_consequence_irreversible',
    'delete_generation_consequence_file',
    'delete_generation_confirm',
    'delete_generation_busy',
    'delete_generation_done',
    'delete_generation_error',
  ] as const;

  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    for (const key of deleteKeys) {
      assert.ok(dictionary[key].trim(), key);
    }
    assert.match(dictionary.delete_review_dialog_body, /immediately|立即|すぐに/);
    assert.match(dictionary.delete_generation_dialog_body, /immediately|立即|すぐに/);
    assert.match(dictionary.delete_review_consequence_original, /24/);
    assert.match(dictionary.delete_review_consequence_original, /eligible|符合.*条件|対象となります/);
    assert.doesNotMatch(
      dictionary.delete_review_consequence_original,
      /will be permanently removed|normally|scheduled|将在 24 小时后被永久清除|通常|24 時間後に(?:完全に)?削除されます/,
    );
    assert.match(dictionary.delete_generation_consequence_file, /24/);
    assert.match(dictionary.delete_generation_consequence_file, /eligible|符合.*条件|対象となります/);
    assert.doesNotMatch(
      dictionary.delete_generation_consequence_file,
      /will be permanently removed|normally|scheduled|将在 24 小时后被永久清除|通常|24 時間後に(?:完全に)?削除されます/,
    );
    assert.match(dictionary.delete_review_consequence_irreversible, /cannot be restored|不可恢复|復元できません/);
    assert.match(dictionary.delete_review_consequence_public, /gallery|长廊|ギャラリー/i);
    assert.match(dictionary.delete_review_consequence_public, /minute|1 分钟|1 分/);
  }

  const legalSource = await readFile(new URL('../src/components/marketing/LegalPageContent.tsx', import.meta.url), 'utf8');
  assert.match(legalSource, /delete your critiques and generated images directly from their own/i);
  assert.match(legalSource, /你可以直接在点评或生成图页面自行删除对应内容/);
  assert.match(legalSource, /講評や生成画像は、それぞれのページからご自身で削除できます/);
});

test('auth outage copy and retry action are localized across en/zh/ja (#108)', () => {
  for (const dictionary of [enTranslations, zhTranslations, jaTranslations]) {
    const translate = (key: keyof typeof enTranslations) => dictionary[key];
    assert.equal(localizedErrorMessage(translate, 'AUTH_UNAVAILABLE'), dictionary.err_auth_unavailable_body);
    assert.ok(dictionary.err_auth_unavailable_body.trim().length > 0);
    assert.ok(dictionary.app_error_retry.trim().length > 0);
    assert.notEqual(dictionary.err_auth_unavailable_body, dictionary.usage_error);
  }
});
