'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Receipt } from 'lucide-react';
import { getBillingPurchase, getUsage } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { returnCopy, returnState, type ReturnState } from '@/lib/payment-return';
import { SkeletonBlock } from '@/components/ui/LoadingSpinner';
import { useI18n } from '@/lib/i18n';
import { reportClientError } from '@/lib/client-error-reporter';
import { consumeCheckoutReturnPath, notifyBillingChange } from '@/lib/checkout-return';

export default function PaymentSuccessPage() {
  return <Suspense fallback={<SkeletonBlock className="h-24 w-full" />}><PaymentReturn /></Suspense>;
}

function PaymentReturn() {
  const { ensureToken, syncPlan, userInfo, captureAuthOwner, isLoading, authUnavailable } = useAuth();
  const { locale, t } = useI18n();
  const copy = returnCopy[locale];
  const purchase = useSearchParams().get('purchase');
  const owner = userInfo && userInfo.plan !== 'guest' ? userInfo.user_id : null;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    owner: string; purchase: string | null; state: ReturnState; attempt: number;
  } | null>(null);
  const [returnPath, setReturnPath] = useState<string | null>(null);

  useEffect(() => {
    const path = consumeCheckoutReturnPath();
    if (path && !path.includes('\\')) setReturnPath(path);
  }, []);

  useEffect(() => {
    if (!owner || isLoading || authUnavailable) return;
    const controller = new AbortController();
    const { signal } = controller;
    const stillOwner = captureAuthOwner(owner);
    const active = () => !signal.aborted && stillOwner();
    let timer: number | undefined;
    const deadline = window.setTimeout(() => {
      if (!active()) return;
      controller.abort();
      setResult({ owner, purchase, state: 'error', attempt });
    }, 30000);

    async function check(index: number) {
      if (!owner || !active()) return;
      try {
        if (purchase !== null && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(purchase)) {
          window.clearTimeout(deadline);
          setResult({ owner, purchase, state: 'error', attempt });
          return;
        }
        const token = await ensureToken();
        if (!active()) return;
        const order = purchase ? await getBillingPurchase(token, purchase, signal) : null;
        if (!active()) return;
        const usage = await getUsage(token, { force: true, signal });
        if (!active()) return;
        syncPlan(usage.plan);
        const state = returnState(order, usage.plan);
        if (state === 'pending' && index < 5) {
          timer = window.setTimeout(() => void check(index + 1), 2500);
        } else {
          window.clearTimeout(deadline);
          if (order?.status === 'fulfilled' || order?.status === 'refunded' || order?.status === 'review' || !order) {
            notifyBillingChange(owner);
          }
          setResult({ owner, purchase, state, attempt });
        }
      } catch (err) {
        if (!active()) return;
        window.clearTimeout(deadline);
        reportClientError(err, { source: 'payment_return', sampleRate: 1 });
        setResult({ owner, purchase, state: 'error', attempt });
      }
    }

    void check(0);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
    };
  }, [attempt, authUnavailable, captureAuthOwner, ensureToken, isLoading, owner, purchase, syncPlan]);

  const current = result?.owner === owner && result.purchase === purchase && result.attempt === attempt;
  const state = isLoading ? 'pending' : authUnavailable ? 'error' : !owner ? 'login' : current ? result.state : 'pending';
  const retry = !isLoading && !authUnavailable && current && (state === 'pending' || state === 'error');
  const StatusIcon = state === 'credits' || state === 'pro' ? CheckCircle2 : Receipt;

  return (
    <div className="min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-16 animate-fade-in">
        <div className="border border-gold/20 bg-raised rounded-2xl p-8 sm:p-10 shadow-[0_20px_80px_rgba(0,0,0,0.18)]">
          <div className="flex items-center gap-3 text-gold mb-5">
            <StatusIcon size={28} />
            <p className="text-xs font-mono tracking-[0.3em] uppercase">{t('payment_success_label')}</p>
          </div>

          <div role="status">
            <h1 className="font-display text-4xl sm:text-5xl text-ink mb-4">{copy[state]}</h1>
            <p className="text-sm sm:text-base text-ink leading-relaxed">
              {state === 'error' ? t('payment_success_error') : state === 'pending' ? copy.wait : copy.account}
            </p>
          </div>
          {retry && (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-4 text-sm text-gold underline">
              {copy.retry}
            </button>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            {returnPath && (
              <Link
                href={returnPath}
                className="inline-flex items-center justify-center gap-2 text-sm text-void bg-gold hover:bg-gold-light transition-colors rounded-lg px-4 py-3"
              >
                {t('payment_success_return_cta')}
                <ArrowRight size={14} />
              </Link>
            )}
            <Link
              href="/account/usage"
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm transition-colors ${
                returnPath
                  ? 'border border-border text-ink hover:border-gold/40 hover:bg-gold/5'
                  : 'bg-gold text-void hover:bg-gold-light'
              }`}
            >
              {t('payment_success_usage_cta')}
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center justify-center gap-2 text-sm text-ink border border-border rounded-lg px-4 py-3 hover:border-gold/40 hover:bg-gold/5 transition-colors"
            >
              {t('payment_success_workspace_cta')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
