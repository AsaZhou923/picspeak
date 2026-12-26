import type { getBillingPurchase } from './api';
import type { UsageResponse } from './types';

type Purchase = Awaited<ReturnType<typeof getBillingPurchase>>;
export type ReturnState = 'pending' | 'failed' | 'refunded' | 'review' | 'credits' | 'pro' | 'legacy' | 'error' | 'login';

// Older links have no verifiable order ID. Show the account status without
// attributing existing access (or a prior credit balance) to this checkout.
export function returnState(purchase: Purchase | null, plan: UsageResponse['plan']): ReturnState {
  if (!purchase) return plan === 'pro' ? 'legacy' : 'pending';
  if (purchase.status === 'refunded' || purchase.status === 'failed' || purchase.status === 'review') return purchase.status;
  if (purchase.status !== 'fulfilled') return 'pending';
  if (purchase.sku === 'image_credits_300') return 'credits';
  return plan === 'pro' ? 'pro' : 'legacy';
}

export const returnCopy = {
  zh: {
    pending: '正在确认订单',
    error: '暂时无法核实订单',
    login: '请登录购买时使用的账号',
    credits: '300 点生图积分已发放',
    pro: '订单已完成，Pro 已开通',
    legacy: '查看当前账户权益',
    refunded: '这笔订单已退款',
    review: '退款状态有变，需人工核对，请勿重复付款',
    failed: '这笔订单未完成',
    account: '请前往用量页面查看最新套餐、有效期和积分余额。',
    wait: '如果已付款，请勿重复下单。稍后可在用量页面核对权益。',
    retry: '重新查询',
  },
  en: {
    pending: 'Checking your order',
    error: 'We couldn’t verify your order',
    login: 'Sign in with the account you used at checkout',
    credits: '300 image credits delivered',
    pro: 'Order confirmed. Pro is active.',
    legacy: 'Check your account benefits',
    refunded: 'This order was refunded',
    review: 'Your refund needs review. Please do not pay again.',
    failed: 'This order did not complete',
    account: 'Visit Usage for your current plan, access dates and credit balance.',
    wait: 'If you already paid, please don’t pay again. Check Usage in a few minutes.',
    retry: 'Check again',
  },
  ja: {
    pending: 'ご注文を確認しています',
    error: 'ご注文を確認できませんでした',
    login: '購入時のアカウントでログインしてください',
    credits: '画像生成用の300クレジットを付与しました',
    pro: 'お支払いを確認し、Pro が有効になりました',
    legacy: 'アカウントの利用状況をご確認ください',
    refunded: 'このご注文は返金されました',
    review: '返金状況の確認が必要です。再度お支払いにならないでください。',
    failed: 'このご注文は完了していません',
    account: '利用状況ページで現在のプラン、有効期限、クレジット残高を確認できます。',
    wait: 'お支払い済みの場合は再度購入せず、しばらくしてから利用状況をご確認ください。',
    retry: 'もう一度確認',
  },
} as const;
