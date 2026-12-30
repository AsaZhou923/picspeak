'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { getBlogUi } from '@/lib/blog-ui';
import { useI18n } from '@/lib/i18n';
import { useState, useEffect } from 'react';
import { HeaderRightControls } from './HeaderControls';
import MobileTabBar from './MobileTabBar';
import { getHeaderVisibilityState } from './header-auth-visibility';
import { usePracticeEnabled } from '@/features/practice/usePracticeEnabled';

export default function Header() {
  const { userInfo } = useAuth();
  const practiceEnabled = usePracticeEnabled();
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const blogUi = getBlogUi(locale);
  const homeHref = `/${locale}`;
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const headerVisibility = getHeaderVisibilityState({
    hasHydrated,
    userInfo,
  });

  const homeActive = pathname === '/' || pathname === homeHref;
  const isActive = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);
  const desktopLinkClass = (active: boolean) =>
    `whitespace-nowrap transition-colors ${active
      ? 'font-semibold text-gold underline decoration-gold decoration-2 underline-offset-8'
      : 'text-ink-muted hover:text-ink'}`;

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

        {/* Nav */}
        <nav className="hidden md:flex items-center gap-3 text-[13px] lg:gap-5 xl:gap-6 xl:text-sm">
          <Link href={homeHref} aria-current={homeActive ? 'page' : undefined} className={desktopLinkClass(homeActive)}>
            {t('nav_home')}
          </Link>
          <Link href="/workspace" aria-current={isActive('/workspace') ? 'page' : undefined} className={desktopLinkClass(isActive('/workspace'))}>
            {t('nav_critique')}
          </Link>
          {practiceEnabled === true && <Link href="/account/practice" aria-current={isActive('/account/practice') ? 'page' : undefined} className={desktopLinkClass(isActive('/account/practice'))}>
            {t('nav_practice')}
          </Link>}
          <Link href="/generate" aria-current={isActive('/generate') ? 'page' : undefined} className={desktopLinkClass(isActive('/generate'))}>
            {t('nav_generate')}
          </Link>
          <Link href="/gallery" aria-current={isActive('/gallery') ? 'page' : undefined} className={desktopLinkClass(isActive('/gallery'))}>
            {t('nav_gallery')}
          </Link>
          <Link href={`/${locale}/blog`} aria-current={isActive(`/${locale}/blog`) ? 'page' : undefined} className={desktopLinkClass(isActive(`/${locale}/blog`))}>
            {blogUi.navLabel}
          </Link>
          {headerVisibility.showUsageNav && (
            <Link href="/account/usage" aria-current={isActive('/account/usage') ? 'page' : undefined} className={desktopLinkClass(isActive('/account/usage'))}>
              {t('nav_usage')}
            </Link>
          )}
        </nav>

        <HeaderRightControls headerVisibility={headerVisibility} className="shrink-0" />
      </div>

      {headerVisibility.showMobileTabs && <MobileTabBar />}
    </header>
  );
}
