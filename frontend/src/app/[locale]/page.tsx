import { notFound } from 'next/navigation';
import type { Locale } from '@/lib/i18n';
import { HomePageContent } from '@/components/home/HomePageClient';
import { HomeSeoFallback } from '@/components/home/HomeSeoFallback';
import HomeStructuredData from '@/components/home/HomeStructuredData';
import { VALID_LOCALES } from './locales';


/**
 * /zh, /en, /ja — locale-pinned home pages.
 *
 * The locale root supplies the document language and translation provider
 * from the URL, allowing these pages to render once at build time.
 */
export default async function LocalePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!VALID_LOCALES.includes(locale as Locale)) {
    notFound();
  }

  const pinnedLocale = locale as Locale;

  return (
    <>
      <HomeStructuredData locale={pinnedLocale} />
      <HomeSeoFallback locale={pinnedLocale} />
      <HomePageContent />
    </>
  );
}
