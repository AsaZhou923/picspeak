import { useCallback } from 'react';
import { usePrepareCheckout } from '@/components/billing/CheckoutProvider';
import { createBillingCheckout } from './api';
import {
  closeExternalCheckoutWindow,
  navigateExternalCheckoutWindow,
} from './external-checkout-window';
import { useI18n } from './i18n';
import { trackProductEvent } from './product-analytics';

export const CN_PRO_CHECKOUT_TIP =
  'Pro 一次性开通 30 天，不自动续费。美元标价 $3.99，实际金额以所选支付方式的结账页为准。';

const ACCOUNT_USAGE_PATH = '/account/usage';

export function useProCheckout() {
  const { locale } = useI18n();
  const prepare = usePrepareCheckout();
  return useCallback(async () => {
    const ready = await prepare('pro_pass');
    if (!ready) return;
    const { token, checkoutWindow, wallet } = ready;
    void trackProductEvent('upgrade_pro_clicked', {
      locale,
      pagePath: typeof window === 'undefined' ? '/account/usage' : window.location.pathname,
      metadata: {
        offer: locale === 'zh' ? 'pro_pass' : 'recurring',
      },
    });

    try {
      const response = await createBillingCheckout(token, 'pro', locale, wallet);

      if (response.status === 'already_active') {
        closeExternalCheckoutWindow(checkoutWindow);
        if (typeof window !== 'undefined') {
          window.location.assign(ACCOUNT_USAGE_PATH);
        }
        return;
      }

      if (!response.checkout_url) {
        throw new Error('Checkout URL is missing');
      }

      if (!navigateExternalCheckoutWindow(checkoutWindow, response.checkout_url)) {
        throw new Error('Checkout window was blocked');
      }
    } catch (error) {
      closeExternalCheckoutWindow(checkoutWindow);
      throw error;
    }
  }, [locale, prepare]);
}
