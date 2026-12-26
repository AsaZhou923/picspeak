'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, KeyRound, X } from 'lucide-react';
import { getUsage } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { rememberCheckoutReturnPath } from '@/lib/checkout-return';
import { closeExternalCheckoutWindow, openExternalCheckoutWindow } from '@/lib/external-checkout-window';
import { useModalFocusTrap } from '@/lib/hooks/useModalFocusTrap';
import { useI18n } from '@/lib/i18n';
import type { WalletMethod, WalletOffer, WalletProduct, WalletSelection } from '@/lib/types';
import ActivationCodeModal from './ActivationCodeModal';

type Ready = { token: string; checkoutWindow: Window | null; wallet?: WalletSelection };
type PrepareCheckout = (product: WalletProduct) => Promise<Ready | null>;
const CheckoutContext = createContext<PrepareCheckout | null>(null);

export function usePrepareCheckout() {
  const prepare = useContext(CheckoutContext);
  if (!prepare) throw new Error('CheckoutProvider is required');
  return prepare;
}

type Choice = {
  product: WalletProduct;
  offer: WalletOffer;
  select: (method?: WalletMethod) => void;
  cancel: () => void;
};

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  const { userInfo, captureAuthOwner, ensureToken } = useAuth();
  const owner = userInfo?.user_id;
  const [choice, setChoice] = useState<Choice | null>(null);
  const [redeem, setRedeem] = useState(false);
  const pending = useRef<Choice | null>(null);
  const scope = useRef(0);

  useEffect(() => {
    const epoch = scope.current;
    setChoice(null);
    setRedeem(false);
    return () => {
      scope.current = epoch + 1;
      pending.current?.cancel();
      pending.current = null;
    };
  }, [owner, locale]);

  const prepare = useCallback<PrepareCheckout>(async (product) => {
    if (!owner || pending.current) return null;
    const stillOwner = captureAuthOwner(owner);
    const requestScope = scope.current;
    const current = () => stillOwner() && requestScope === scope.current;
    const open = () => {
      // A new tab inherits session storage at the instant window.open runs.
      rememberCheckoutReturnPath();
      return openExternalCheckoutWindow(t('usage_checkout_loading'));
    };
    // Keep direct checkout in the original click gesture for English and Japanese.
    let checkoutWindow = locale === 'zh' ? null : open();
    try {
      const token = await ensureToken();
      const offer = locale === 'zh' ? (await getUsage(token)).wallet_offers?.[product] : undefined;
      if (!current() || pending.current) {
        closeExternalCheckoutWindow(checkoutWindow);
        return null;
      }
      if (!offer?.methods.length) {
        if (locale === 'zh') checkoutWindow = open();
        return { token, checkoutWindow };
      }

      return new Promise<Ready | null>((resolve) => {
        const request: Choice = {
          product, offer, cancel: () => resolve(null),
          select(method) {
            if (pending.current !== request) return;
            pending.current = null;
            setChoice(null);
            if (!current()) return resolve(null);
            resolve({
              token, checkoutWindow: open(),
              wallet: method ? { method, confirmed_country: 'CN', amount_fen: offer.amount_fen } : undefined,
            });
          },
        };
        pending.current = request;
        setChoice(request);
      });
    } catch (error) {
      closeExternalCheckoutWindow(checkoutWindow);
      throw error;
    }
  }, [captureAuthOwner, ensureToken, locale, owner, t]);

  const close = useCallback(() => {
    pending.current?.cancel();
    pending.current = null;
    setChoice(null);
  }, []);

  return (
    <CheckoutContext.Provider value={prepare}>
      {children}
      {choice && locale === 'zh' && (
        <CheckoutDialog choice={choice} onClose={close} onRedeem={() => { close(); setRedeem(true); }} />
      )}
      {redeem && <ActivationCodeModal open onClose={() => setRedeem(false)} />}
    </CheckoutContext.Provider>
  );
}

function CheckoutDialog({ choice, onClose, onRedeem }: {
  choice: Choice; onClose: () => void; onRedeem: () => void;
}) {
  const { t } = useI18n();
  const ref = useModalFocusTrap<HTMLDivElement>({ open: true, onClose });
  const pass = choice.product === 'pro_pass';
  const price = (choice.offer.amount_fen / 100).toFixed(2);
  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="checkout-heading" tabIndex={-1}
        className="relative max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-ink shadow-2xl">
        <button type="button" onClick={onClose} aria-label={t('quota_modal_close')}
          className="absolute right-3 top-3 rounded-full p-2.5 text-ink-muted hover:bg-white/10 hover:text-ink">
          <X size={18} />
        </button>
        <h2 id="checkout-heading" className="pr-8 text-xl font-semibold">
          {t(pass ? 'checkout_pass_title' : 'checkout_credits_title')}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{t('checkout_once')}</p>
        <button type="button" onClick={() => choice.select()}
          className="mt-6 flex w-full items-center gap-2 rounded-lg bg-gold px-4 py-3.5 text-sm font-semibold text-void hover:bg-gold-light">
          <CreditCard size={17} />{t('checkout_card')}<span className="ml-auto">$3.99</span>
        </button>
        <p id="wallet-terms" className="mb-3 mt-5 text-xs leading-5 text-ink-muted">{t('checkout_wallet_terms')}</p>
        <div className="flex gap-3">
          {choice.offer.methods.map((method) => (
            <button key={method} type="button" aria-describedby="wallet-terms" onClick={() => choice.select(method)}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg border border-border bg-white/5 px-2 py-3 text-sm font-medium hover:border-gold/60 hover:bg-gold/5">
              {t(method === 'alipay' ? 'checkout_alipay' : 'checkout_wechat')}
              <span className="text-xs tabular-nums text-ink-muted">¥{price} CNY</span>
            </button>
          ))}
        </div>
        {pass && (
          <button type="button" onClick={onRedeem}
            className="mt-5 flex w-full items-center justify-center gap-2 border-t border-border pt-4 text-sm text-ink-muted hover:text-gold">
            <KeyRound size={15} />{t('activation_code_title')}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
