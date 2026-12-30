import { localeToIntlLocale, normalizeLocale } from './locale';
import type { ImageType } from './types';

/**
 * Localized copy for the account reviews history page.
 *
 * Previously this text lived inline in `app/account/reviews/page.tsx` as four
 * `getXxxCopy(locale)` functions plus a couple of stray `locale === ...`
 * ternaries. It follows the same pattern as `lib/pro-conversion.ts`: one
 * `COPY` record keyed by locale, with thin accessor functions as the public
 * API so callers pass a raw locale string.
 */

export type ReviewHistoryLocale = 'zh' | 'en' | 'ja';

export type ReviewHistoryCopy = {
  filtersLabel: string;
  from: string;
  to: string;
  minScore: string;
  maxScore: string;
  imageType: string;
  allTypes: string;
  apply: string;
  reset: string;
  shared: string;
  followUp: string;
  galleryRejected: string;
  invalidDate: string;
  /** Lead sentences for failures on this page; the stable-code explanation follows. */
  loadFailed: string;
  loadMoreFailed: string;
  saveFailed: string;
  /** The draft was withdrawn while its save was still running. */
  saveUnconfirmed: string;
  createShareFailed: string;
  revokeShareFailed: string;
  addGalleryFailed: string;
  removeGalleryFailed: string;
  stopAllFailed: string;
  refreshFailed: string;
  readbackFailed: string;
  tryAgain: string;
  discardDraft: string;
};

export type ReviewHistoryGrowthCopy = {
  label: string;
  title: string;
  body: string;
  scoreVersionLabel: string;
  mixedVersionNotice: (count: number) => string;
  recentAverage: string;
  previousAverage: string;
  recentList: string;
  commonGaps: string;
  trendUp: string;
  trendDown: string;
  trendFlat: string;
  averageLabel: string;
  lowCountLabel: (count: number) => string;
  emptyPrevious: string;
};

export type PracticeThemeIntensity = 'recover' | 'stabilize' | 'extend';

export type ReviewHistoryPracticeThemeCopy = {
  windowLabel: string;
  practiceLabel: string;
  title: string;
  body: string;
  noWeak: string;
};

type LocaleCopy = {
  history: ReviewHistoryCopy;
  growth: ReviewHistoryGrowthCopy;
  /** Static label map for each image type shown in filters and cards. */
  imageTypeLabels: Record<ImageType, string>;
};

const COPY: Record<ReviewHistoryLocale, LocaleCopy> = {
  zh: {
    history: {
      filtersLabel: '筛选条件',
      from: '开始时间',
      to: '结束时间',
      minScore: '最低评分',
      maxScore: '最高评分',
      imageType: '图片类型',
      allTypes: '全部类型',
      apply: '应用筛选',
      reset: '重置',
      shared: '已分享',
      followUp: '关联复盘',
      galleryRejected: '长廊审核未通过',
      invalidDate: '请输入有效日期，格式为 yyyy/mm/dd',
      loadFailed: '历史记录没有加载成功。',
      loadMoreFailed: '更多记录没有加载成功，已加载的内容仍在。',
      saveFailed: '标签和备注没有确认保存，草稿仍保留在这里。',
      saveUnconfirmed: '标签和备注没有确认保存。',
      createShareFailed: '分享链接没有确认创建。',
      revokeShareFailed: '分享链接没有确认关闭，请当作仍可访问。',
      addGalleryFailed: '长廊申请没有确认提交。',
      removeGalleryFailed: '没有确认移出长廊，请当作仍在展示。',
      stopAllFailed: '没有确认关闭公开访问，请当作仍可访问。',
      refreshFailed: '公开状态没有加载成功。',
      readbackFailed: '操作已提交，但没能读取最新状态。',
      tryAgain: '请稍后重试。',
      discardDraft: '当前标签或备注还没保存。放弃草稿并继续吗？',
    },
    growth: {
      label: '近期作品表现',
      title: '按已加载点评查看作品记录',
      body: '这里汇总最近样本的评分和反复偏弱的维度，只代表这些作品在当前标尺下的表现，不等于已验证能力提升。',
      scoreVersionLabel: '当前标尺',
      mixedVersionNotice: (count: number) => `已排除 ${count} 条评分标尺、模型配置或来源不同/未知的记录`,
      recentAverage: '最近 3 条样本均分',
      previousAverage: '再前 3 条样本均分',
      recentList: '最近 3 次点评',
      commonGaps: '反复掉分的维度',
      trendUp: '近期样本更高',
      trendDown: '近期样本更低',
      trendFlat: '近期样本接近',
      averageLabel: '均分',
      lowCountLabel: (count: number) => `${count} 次低于 7 分`,
      emptyPrevious: '还没有足够的上一轮数据可供对比',
    },
    imageTypeLabels: {
      default: '默认',
      landscape: '风景',
      portrait: '人像',
      street: '街拍',
      still_life: '静物',
      architecture: '建筑',
    },
  },
  en: {
    history: {
      filtersLabel: 'Filters',
      from: 'From',
      to: 'To',
      minScore: 'Min score',
      maxScore: 'Max score',
      imageType: 'Image type',
      allTypes: 'All types',
      apply: 'Apply',
      reset: 'Reset',
      shared: 'Shared',
      followUp: 'Linked replay',
      galleryRejected: 'Gallery rejected',
      invalidDate: 'Enter a valid date in yyyy/mm/dd format',
      loadFailed: 'Your history did not load.',
      loadMoreFailed: 'More records did not load. The ones already loaded are still here.',
      saveFailed: 'Your tags and note were not confirmed as saved. The draft is still here.',
      saveUnconfirmed: 'Your tags and note were not confirmed as saved.',
      createShareFailed: 'The share link was not confirmed as created.',
      revokeShareFailed: 'The share link was not confirmed as disabled. Treat it as still accessible.',
      addGalleryFailed: 'The gallery submission was not confirmed.',
      removeGalleryFailed: 'Removal from the gallery was not confirmed. Treat the work as still visible.',
      stopAllFailed: 'Public access was not confirmed as disabled. Treat it as still accessible.',
      refreshFailed: 'The sharing status did not load.',
      readbackFailed: 'Your change was submitted, but the latest status could not be read.',
      tryAgain: 'Please try again.',
      discardDraft: 'Your tags or note are not saved. Discard the draft and continue?',
    },
    growth: {
      label: 'Recent Work Performance',
      title: 'Read the loaded critique records as a sample',
      body: 'This summarizes the recent scored works and repeated weak dimensions under the current rubric. It is not a verified skill-growth claim.',
      scoreVersionLabel: 'Current rubric',
      mixedVersionNotice: (count: number) => `${count} records with a different or unknown rubric, model profile, or provenance were excluded`,
      recentAverage: 'Recent 3 sample avg',
      previousAverage: 'Previous 3 sample avg',
      recentList: 'Most recent three critiques',
      commonGaps: 'Dimensions that keep dragging',
      trendUp: 'Recent sample is higher',
      trendDown: 'Recent sample is lower',
      trendFlat: 'Recent sample is similar',
      averageLabel: 'Avg',
      lowCountLabel: (count: number) => `${count} reviews under 7`,
      emptyPrevious: 'Need three more critiques to compare the previous batch',
    },
    imageTypeLabels: {
      default: 'Default',
      landscape: 'Landscape',
      portrait: 'Portrait',
      street: 'Street',
      still_life: 'Still Life',
      architecture: 'Architecture',
    },
  },
  ja: {
    history: {
      filtersLabel: '絞り込み',
      from: '開始日',
      to: '終了日',
      minScore: '最低スコア',
      maxScore: '最高スコア',
      imageType: '写真タイプ',
      allTypes: 'すべて',
      apply: '適用',
      reset: 'リセット',
      shared: '共有済み',
      followUp: '再分析元',
      galleryRejected: 'ギャラリー審査未通過',
      invalidDate: '有効な日付を yyyy/mm/dd 形式で入力してください',
      loadFailed: '履歴を読み込めませんでした。',
      loadMoreFailed: '続きの記録を読み込めませんでした。読み込み済みの内容は残っています。',
      saveFailed: 'タグとメモの保存を確認できませんでした。下書きは残っています。',
      saveUnconfirmed: 'タグとメモの保存を確認できませんでした。',
      createShareFailed: '共有リンクの作成を確認できませんでした。',
      revokeShareFailed: '共有リンクの無効化を確認できませんでした。まだ閲覧できるものとして扱ってください。',
      addGalleryFailed: 'ギャラリーへの申請を確認できませんでした。',
      removeGalleryFailed: 'ギャラリーからの取り下げを確認できませんでした。まだ表示されているものとして扱ってください。',
      stopAllFailed: '公開の停止を確認できませんでした。まだ閲覧できるものとして扱ってください。',
      refreshFailed: '公開状態を読み込めませんでした。',
      readbackFailed: '変更は送信されましたが、最新の状態を取得できませんでした。',
      tryAgain: 'もう一度お試しください。',
      discardDraft: 'タグまたはメモが保存されていません。下書きを破棄して続けますか？',
    },
    growth: {
      label: '最近の作品パフォーマンス',
      title: '読み込んだ講評をサンプルとして見る',
      body: '現在の基準で最近の作品スコアと弱い次元を整理します。検証済みの技能向上を示すものではありません。',
      scoreVersionLabel: '現在の基準',
      mixedVersionNotice: (count: number) => `基準、モデル設定、または来歴が異なる/不明な記録を ${count} 件除外しました`,
      recentAverage: '直近 3 件の平均',
      previousAverage: 'その前 3 件の平均',
      recentList: '直近 3 回の講評',
      commonGaps: '繰り返し弱い次元',
      trendUp: '直近サンプルが高め',
      trendDown: '直近サンプルが低め',
      trendFlat: '直近サンプルは近い',
      averageLabel: '平均',
      lowCountLabel: (count: number) => `${count} 回で 7 未満`,
      emptyPrevious: '比較用の 3 回がまだありません',
    },
    imageTypeLabels: {
      default: '標準',
      landscape: '風景',
      portrait: 'ポートレート',
      street: 'ストリート',
      still_life: '静物',
      architecture: '建築',
    },
  },
};

export function getHistoryCopy(locale: string): ReviewHistoryCopy {
  return COPY[normalizeLocale(locale)].history;
}

export function getHistoryGrowthCopy(locale: string): ReviewHistoryGrowthCopy {
  return COPY[normalizeLocale(locale)].growth;
}

export function getImageTypeLabel(locale: string, imageType?: ImageType): string {
  const normalized = imageType ?? 'default';
  return COPY[normalizeLocale(locale)].imageTypeLabels[normalized];
}

/** BCP-47 tag (e.g. `zh-CN`) suitable for `toLocaleString` and friends. */
/**
 * BCP-47 tag (e.g. `zh-CN`) suitable for `toLocaleString` and friends.
 * Thin wrapper over the shared `localeToIntlLocale` helper.
 */
export function getHistoryIntlLocale(locale: string): string {
  return localeToIntlLocale(locale);
}

/**
 * Practice-theme copy depends on runtime context (the weak dimension label, the
 * recommended intensity, Pro vs Free, and how much history was analyzed), so it
 * is assembled per call rather than stored statically.
 */
export function getHistoryPracticeThemeCopy(
  locale: string,
  dimensionLabel: string,
  intensity: PracticeThemeIntensity,
  isPro: boolean,
  analyzedCount: number,
  totalCount: number,
): ReviewHistoryPracticeThemeCopy {
  const lc = normalizeLocale(locale);

  if (lc === 'ja') {
    const action = intensity === 'recover' ? '立て直す' : intensity === 'extend' ? '伸ばす' : '安定させる';
    return {
      windowLabel: isPro
        ? `Pro long trend · ${analyzedCount} reviews`
        : `Free recent window · ${analyzedCount}/${totalCount} reviews`,
      practiceLabel: 'Next Practice',
      title: `${dimensionLabel}を${action}`,
      body: isPro
        ? '読み込まれている履歴全体から次の練習テーマを選んでいます。'
        : 'Free では直近の履歴で傾向を読みます。長い期間の弱点変化は Pro で確認できます。',
      noWeak: '7 未満の反復弱点はまだありません。最低平均の次元を次の練習候補にしています。',
    };
  }

  if (lc === 'en') {
    const action = intensity === 'recover' ? 'recover' : intensity === 'extend' ? 'extend' : 'stabilize';
    return {
      windowLabel: isPro
        ? `Pro long trend · ${analyzedCount} reviews`
        : `Free recent window · ${analyzedCount}/${totalCount} reviews`,
      practiceLabel: 'Next Practice',
      title: `${action} ${dimensionLabel}`,
      body: isPro
        ? 'This practice theme is calculated from the loaded long-term history.'
        : 'Free reads the recent window. Pro keeps the longer trail so weak dimensions can be compared across more shoots.',
      noWeak: 'No repeated dimension is under 7 yet. The lowest average dimension becomes the next practice candidate.',
    };
  }

  const action = intensity === 'recover' ? '拉回' : intensity === 'extend' ? '继续放大' : '稳定';
  return {
    windowLabel: isPro
      ? `Pro 长周期趋势 · ${analyzedCount} 条记录`
      : `Free 最近窗口 · ${analyzedCount}/${totalCount} 条记录`,
    practiceLabel: '下一轮练习',
    title: `${action}${dimensionLabel}`,
    body: isPro
      ? '当前练习主题来自已加载的完整历史窗口，更适合观察长期弱项是否改善。'
      : 'Free 先用最近窗口判断趋势；升级 Pro 后可以用更长历史追踪弱项和复拍进步。',
    noWeak: '目前没有反复低于 7 分的维度，已用平均分最低的维度作为下一轮练习候选。',
  };
}
