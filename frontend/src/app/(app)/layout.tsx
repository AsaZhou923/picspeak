import { headers } from 'next/headers';
import RootDocument from '@/components/layout/RootDocument';
import { isSupportedLocale } from '@/lib/locale';

export { metadata } from '@/components/layout/RootDocument';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const requestLocale = requestHeaders.get('x-picspeak-locale');
  const initialLocale = isSupportedLocale(requestLocale) ? requestLocale : undefined;

  return <RootDocument initialLocale={initialLocale}>{children}</RootDocument>;
}
