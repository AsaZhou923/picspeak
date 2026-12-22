'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { siteConfig } from '@/lib/site';

export default function AffiliatePageContent() {
  const { t, locale } = useI18n();

  return (
    <div className="mx-auto max-w-2xl px-6 py-16 text-ink sm:py-24">
      <h1 className="font-display text-3xl sm:text-4xl">{t('affiliate_title')}</h1>
      <p className="mt-6 text-lg">{t('affiliate_notice')}</p>
      <p className="mt-3 leading-7 text-ink-muted">{t('affiliate_help')}</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <a href={`mailto:${siteConfig.author.email}`} className="ui-action-secondary px-5 py-3">
          {t('affiliate_contact')}
        </a>
        <Link href={`/${locale}`} className="ui-action-secondary px-5 py-3">
          {t('footer_home')}
        </Link>
      </div>
    </div>
  );
}
