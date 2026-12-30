'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { getBlogUi } from '@/lib/blog-ui';
import { useI18n } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { HeaderRightControls } from './HeaderControls';
import MobileTabBar from './MobileTabBar';
import { getHeaderVisibilityState } from './header-auth-visibility';
import { usePracticeEnabled } from '@/features/practice/usePracticeEnabled';

const MARKETING_LINKS: Array<
  | { href: string; key: 'nav_home' | 'nav_critique' | 'nav_practice' | 'nav_generate' | 'nav_gallery' | 'nav_usage' }
  | { kind: 'blog' }
> = [
  { href: '/', key: 'nav_home' },
  { href: '/workspace', key: 'nav_critique' },
  { href: '/account/practice', key: 'nav_practice' },
  { href: '/generate', key: 'nav_generate' },
  { href: '/gallery', key: 'nav_gallery' },
  { kind: 'blog' },
  { href: '/account/usage', key: 'nav_usage' },
];

export default function MarketingHeader() {
  const { userInfo } = useAuth();
  const practiceEnabled = usePracticeEnabled();
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const blogUi = getBlogUi(locale);
  const homeHref = `/${locale}`;
  const [hasHydrated, setHasHydrated] = useState(false);
  const normalizedPathname = pathname?.replace(/^\/(zh|en|ja)(?=\/|$)/, '') || '/';

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const headerVisibility = getHeaderVisibilityState({
    hasHydrated,
    userInfo,
  });

  const isActive = (href: string) =>
    href === '/'
      ? normalizedPathname === href
      : normalizedPathname === href || normalizedPathname.startsWith(`${href}/`);

  const activeClass = (href: string) =>
    isActive(href)
      ? 'whitespace-nowrap font-semibold text-gold underline decoration-gold decoration-2 underline-offset-8'
      : 'whitespace-nowrap text-ink-muted hover:text-ink';

  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle bg-void">
      <div className="max-w-editorial mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href={homeHref}
            aria-label={`PicSpeak ${t('nav_home')}`}
            className="-ml-2 flex h-11 shrink-0 items-center gap-2 px-2 text-ink transition-colors hover:text-gold md:ml-0 md:px-0"
          >
            <Image
              src="/brand-mark.svg"
              alt=""
              width={28}
              height={28}
              className="rounded object-contain"
              priority
            />
            <span className="font-display text-lg font-black hidden sm:inline md:hidden lg:inline">PicSpeak</span>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-3 text-[13px] lg:gap-5 xl:gap-6 xl:text-sm">
          {MARKETING_LINKS.map((link) => {
            if ('href' in link && link.href === '/account/practice' && practiceEnabled !== true) return null;
            if (!('href' in link)) {
              return (
                <Link key="blog" href={`/${locale}/blog`} aria-current={isActive('/blog') ? 'page' : undefined} className={`transition-colors ${activeClass('/blog')}`}>
                  {blogUi.navLabel}
                </Link>
              );
            }

            const href = link.href === '/' ? homeHref : link.href;
            return (
              <Link key={href} href={href} aria-current={isActive(link.href) ? 'page' : undefined} className={`transition-colors ${activeClass(link.href)}`}>
                {t(link.key)}
              </Link>
            );
          })}
        </nav>

        <HeaderRightControls headerVisibility={headerVisibility} className="shrink-0" />
      </div>

      {headerVisibility.showMobileTabs && <MobileTabBar />}
    </header>
  );
}
