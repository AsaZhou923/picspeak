'use client';

import { useCallback, useState } from 'react';
import { createImageCreditPackCheckout } from '@/lib/api';
import { usePrepareCheckout } from '@/components/billing/CheckoutProvider';
import {
  closeExternalCheckoutWindow,
  navigateExternalCheckoutWindow,
} from '@/lib/external-checkout-window';
import { formatUserFacingError } from '@/lib/error-utils';
import type { Locale, Translator } from '@/lib/i18n';
import { trackProductEvent } from '@/lib/product-analytics';

type CreditPackCurrency = 'usd';
type CreditPackMetadata = Record<string, unknown>;

type StartCreditPackCheckoutOptions = {
  currency?: CreditPackCurrency;
  entrypoint: string;
  pagePath?: string;
  metadata?: CreditPackMetadata;
};

type UseCreditPackCheckoutOptions = {
  locale: Locale;
  t: Translator;
  disabled?: boolean;
  onMessage?: (message: string) => void;
};

function currentPagePath(): string {
  return typeof window === 'undefined' ? '/account/usage' : window.location.pathname;
}

export function useCreditPackCheckout({
  locale,
  t,
  disabled = false,
  onMessage,
}: UseCreditPackCheckoutOptions) {
  const prepareCheckout = usePrepareCheckout();
  const [loadingCurrency, setLoadingCurrency] = useState<CreditPackCurrency | null>(null);
  const [message, setMessage] = useState('');

  const publishMessage = useCallback(
    (nextMessage: string) => {
      setMessage(nextMessage);
      onMessage?.(nextMessage);
    },
    [onMessage],
  );

  const startCreditPackCheckout = useCallback(
    async ({
      currency = 'usd',
      entrypoint,
      pagePath,
      metadata,
    }: StartCreditPackCheckoutOptions) => {
      if (disabled || loadingCurrency) return false;

      let checkoutWindow: Window | null = null;
      setLoadingCurrency(currency);
      publishMessage('');

      try {
        const ready = await prepareCheckout('image_credits_300');
        if (!ready) return false;
        checkoutWindow = ready.checkoutWindow;
        const { token, wallet } = ready;
        const response = await createImageCreditPackCheckout(token, { currency, locale, wallet });

        if (!response.checkout_url) {
          closeExternalCheckoutWindow(checkoutWindow);
          publishMessage(t('usage_checkout_unavailable'));
          return false;
        }

        if (response.status === 'created') void trackProductEvent('credit_pack_checkout_started', {
          token,
          pagePath: pagePath ?? currentPagePath(),
          locale,
          metadata: {
            ...metadata,
            entrypoint,
            pack: response.pack,
            pack_credits: response.credits,
            price: response.price,
          },
        });

        if (!navigateExternalCheckoutWindow(checkoutWindow, response.checkout_url)) {
          throw new Error('Checkout window was blocked');
        }

        return true;
      } catch (err) {
        closeExternalCheckoutWindow(checkoutWindow);
        publishMessage(formatUserFacingError(t, err, t('usage_checkout_unavailable')));
        return false;
      } finally {
        setLoadingCurrency(null);
      }
    },
    [disabled, loadingCurrency, locale, prepareCheckout, publishMessage, t],
  );

  return {
    busy: loadingCurrency !== null,
    loadingCurrency,
    message,
    setMessage: publishMessage,
    startCreditPackCheckout,
  };
}
