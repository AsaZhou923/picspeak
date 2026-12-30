'use client';

import Link from 'next/link';
import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { Bell, BookOpen, ChevronDown, ChevronRight, Clock, Gauge, Heart, Home, LogIn, LogOut, Menu, Moon, Repeat2, Sun, UserPlus, UserRound, Wand2, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { FocusEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { planColor, planLabel } from '@/lib/auth-context';
import useOnClickOutside from '@/lib/hooks/useOnClickOutside';
import { getBlogUi } from '@/lib/blog-ui';
import { LOCALE_LABELS, Locale, useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme-context';
import type { HeaderVisibilityState } from './header-auth-visibility';
import { getRetakeCoachCopy } from '@/lib/retake-coach-copy';
import NotificationBell from '@/features/notifications/NotificationBell';
import { useNotifications } from '@/features/notifications/NotificationProvider';

const AUTH_LABELS: Record<Locale, { signIn: string; signUp: string }> = {
  zh: { signIn: '登录', signUp: '注册' },
  en: { signIn: 'Sign in', signUp: 'Sign up' },
  ja: { signIn: 'サインイン', signUp: '新規登録' },
};

const LOCALE_PREFIXES: readonly string[] = ['zh', 'en', 'ja'];

function useLocaleSwitch() {
  const { setLocale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();

  return (nextLocale: Locale) => {
    setLocale(nextLocale);

    const segments = pathname.split('/');
    if (segments.length >= 2 && LOCALE_PREFIXES.includes(segments[1])) {
      segments[1] = nextLocale;
      router.push(segments.join('/'));
    } else {
      router.refresh();
    }
  };
}

export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const switchLocale = useLocaleSwitch();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useOnClickOutside(ref, () => setOpen(false));

  const handleSwitch = (nextLocale: Locale) => {
    setOpen(false);
    triggerRef.current?.focus();
    switchLocale(nextLocale);
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={ref} className="relative" onKeyDown={handleMenuKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 items-center gap-1 whitespace-nowrap rounded-control px-2 text-sm text-ink-muted transition-colors hover:text-ink"
        aria-label={t('language_switcher_label')}
        aria-expanded={open}
        aria-controls="header-language-options"
      >
        {LOCALE_LABELS[locale]}
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div id="header-language-options" aria-label={t('language_switcher_label')} role="group" className="absolute right-0 top-full z-50 mt-1.5 w-28 overflow-hidden rounded-card border border-border-subtle bg-void shadow-level-3">
          {(Object.keys(LOCALE_LABELS) as Locale[]).map((item) => (
            <button
              key={item}
              onClick={() => handleSwitch(item)}
              aria-pressed={locale === item}
              className={`min-h-11 w-full px-3 py-2 text-left text-sm transition-colors ${
                locale === item ? 'text-gold bg-gold/5' : 'text-ink-muted hover:text-ink hover:bg-raised'
              }`}
            >
              {LOCALE_LABELS[item]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Language, theme and sign-out: these leave the phone top bar so nothing is cut off at 320px. */
function MobileMenuSettings({ onClose, onLogout }: { onClose: () => void; onLogout?: () => void }) {
  const { locale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const switchLocale = useLocaleSwitch();
  const rowClass = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink';

  return (
    <div className="mobile-menu-grid mt-1.5 border-t border-border-subtle pt-1.5">
      <div role="group" aria-label={t('language_switcher_label')} className="flex gap-1">
        {(Object.keys(LOCALE_LABELS) as Locale[]).map((item) => (
          <button
            key={item}
            type="button"
            lang={item}
            aria-pressed={locale === item}
            onClick={() => {
              onClose();
              if (item !== locale) switchLocale(item);
            }}
            className={`min-h-11 flex-1 whitespace-nowrap rounded-control px-1 text-sm transition-colors ${
              locale === item ? 'bg-gold/10 font-semibold text-accent' : 'text-ink-muted hover:bg-raised hover:text-ink'
            }`}
          >
            {LOCALE_LABELS[item]}
          </button>
        ))}
      </div>
      <button type="button" onClick={toggleTheme} className={rowClass}>
        {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        {theme === 'dark' ? t('theme_dark') : t('theme_light')}
      </button>
      {onLogout && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className={rowClass}
        >
          <LogOut size={16} aria-hidden="true" />
          {t('logout')}
        </button>
      )}
    </div>
  );
}

/**
 * From md up to lg the bar has no room for every account action next to the
 * longest labels, so the ones it hides there are offered in the dropdown.
 * `staleSession`: PicSpeak still knows the account but Clerk is signed out.
 */
function NarrowBarAccountActions({
  onClose,
  onLogout,
  staleSession,
}: {
  onClose: () => void;
  onLogout?: () => void;
  staleSession: boolean;
}) {
  const { locale, t } = useI18n();
  const rowClass = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-sm transition-colors hover:bg-raised';

  if (onLogout) {
    return (
      <button
        type="button"
        onClick={() => {
          onClose();
          onLogout();
        }}
        className={`${rowClass} text-ink-muted hover:text-ink lg:hidden`}
      >
        <LogOut size={16} className="shrink-0" aria-hidden="true" />
        {t('logout')}
      </button>
    );
  }

  return (
    <Show when="signed-out">
      {staleSession && (
        <SignInButton mode="modal" fallbackRedirectUrl="/workspace">
          <button type="button" onClick={onClose} className={`${rowClass} text-accent lg:hidden`}>
            <LogIn size={16} className="shrink-0" aria-hidden="true" />
            {AUTH_LABELS[locale].signIn}
          </button>
        </SignInButton>
      )}
      <SignUpButton mode="modal" fallbackRedirectUrl="/workspace">
        <button type="button" onClick={onClose} className={`${rowClass} text-accent ${staleSession ? 'xl:hidden' : 'lg:hidden'}`}>
          <UserPlus size={16} className="shrink-0" aria-hidden="true" />
          {AUTH_LABELS[locale].signUp}
        </button>
      </SignUpButton>
    </Show>
  );
}

/**
 * `desktop` is the dropdown from md up. `mobile` is the phone menu: it also
 * carries the entries the desktop bar shows inline (home, quota, Lens Notes,
 * language, theme). Retake is left out there because the bottom tabs hold it.
 */
function QuickLinksMenu({
  variant = 'desktop',
  onLogout,
}: {
  variant?: 'desktop' | 'mobile';
  onLogout?: () => void;
}) {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const { userInfo } = useAuth();
  const { canReadNotifications } = useNotifications();
  const retakeCopy = getRetakeCoachCopy(locale);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobile = variant === 'mobile';
  const menuId = mobile ? 'header-mobile-menu' : 'header-quick-links';
  const signedIn = Boolean(userInfo && userInfo.plan !== 'guest');

  useOnClickOutside(ref, () => setOpen(false));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeAndRestoreFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    closeAndRestoreFocus();
  };

  // Tabbing past the last entry closes the menu instead of leaving it over the page.
  const handleMenuBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };

  const links: Array<{
    href: string;
    label: string;
    icon: typeof Heart;
    exact?: boolean;
    detail?: string;
  }> = [
    ...(mobile ? [
      { href: `/${locale}`, label: t('nav_home'), icon: Home, exact: true },
      { href: '/account/usage', label: t('nav_usage_plans'), icon: Gauge, detail: signedIn ? planLabel(userInfo!.plan) : undefined },
      { href: `/${locale}/blog`, label: getBlogUi(locale).navLabel, icon: BookOpen },
    ] : []),
    { href: '/account/favorites', label: t('review_nav_favorites'), icon: Heart },
    ...(mobile ? [] : [{ href: '/retake', label: retakeCopy.nav, icon: Repeat2 }]),
    ...(signedIn ? [{ href: '/account/reviews', label: t('nav_history'), icon: Clock }] : []),
    ...(signedIn ? [{ href: '/account/generations', label: t('generation_history_nav'), icon: Wand2 }] : []),
    ...(signedIn && canReadNotifications ? [{ href: '/account/notifications', label: t('notifications_title'), icon: Bell }] : []),
    ...(signedIn ? [{
      href: '/account/profile',
      label: locale === 'zh' ? '公开作品主页' : locale === 'ja' ? '公開作品プロフィール' : 'Public portfolio',
      icon: UserRound,
    }] : []),
  ];

  return (
    <div ref={ref} className="relative" onKeyDown={handleMenuKeyDown} onBlur={handleMenuBlur}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('nav_more')}
        aria-expanded={open}
        aria-controls={menuId}
        className={`flex h-11 min-w-11 items-center justify-center rounded-full border border-border-subtle bg-raised/55 text-sm text-ink-muted transition-all hover:border-gold/30 hover:text-gold ${
          mobile ? '' : 'gap-1 px-2.5'
        } ${open ? 'border-gold/40 text-gold' : ''}`}
      >
        {mobile ? (
          open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />
        ) : (
          <>
            <span className="hidden whitespace-nowrap sm:inline md:hidden xl:inline">{t('nav_more')}</span>
            <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          className={`header-menu-panel rounded-card border border-border-subtle bg-void p-1.5 shadow-level-3 ${mobile ? 'header-menu-panel-mobile' : 'w-48'}`}
        >
          <nav aria-label={t('nav_more')} className={mobile ? 'mobile-menu-grid' : undefined}>
            {links.map(({ href, label, icon: Icon, exact, detail }) => {
              const active = pathname === href || (!exact && Boolean(pathname?.startsWith(`${href}/`)));
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-control px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? 'bg-gold/10 font-semibold text-accent'
                      : 'text-ink-muted hover:bg-raised hover:text-ink'
                  }`}
                >
                  <Icon size={16} className="shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {detail && <span className={`text-xs font-medium ${planColor(userInfo!.plan)}`}>{detail}</span>}
                  <ChevronRight size={13} className="shrink-0 opacity-60" aria-hidden="true" />
                </Link>
              );
            })}
          </nav>
          {mobile ? (
            <MobileMenuSettings onClose={closeAndRestoreFocus} onLogout={onLogout} />
          ) : (
            <NarrowBarAccountActions onClose={closeAndRestoreFocus} onLogout={onLogout} staleSession={signedIn} />
          )}
        </div>
      )}
    </div>
  );
}

function HeaderAuthButtons({ staleSession = false }: { staleSession?: boolean }) {
  const { locale } = useI18n();
  const authLabels = AUTH_LABELS[locale];

  return (
    <Show when="signed-out">
      <SignInButton mode="modal" fallbackRedirectUrl="/workspace">
        <button
          type="button"
          className={`inline-flex h-11 min-w-11 items-center justify-center whitespace-nowrap rounded-control border border-gold/40 px-2 text-[13px] text-gold transition-colors hover:bg-gold/10 sm:px-3 sm:text-sm ${staleSession ? 'md:hidden lg:inline-flex' : ''}`}
        >
          {authLabels.signIn}
        </button>
      </SignInButton>
      <SignUpButton mode="modal" fallbackRedirectUrl="/workspace">
        <button
          type="button"
          className={`${staleSession ? 'hidden sm:inline-flex xl:inline-flex' : 'inline-flex lg:inline-flex'} h-11 min-w-11 items-center justify-center whitespace-nowrap rounded-control border border-border px-2 text-[13px] text-ink-muted transition-colors hover:border-gold/40 hover:text-gold sm:px-3 sm:text-sm md:hidden`}
        >
          {authLabels.signUp}
        </button>
      </SignUpButton>
    </Show>
  );
}

// Clerk's avatar is 28px. Phones get a 44px target; the desktop bar keeps its width.
const USER_BUTTON_APPEARANCE = {
  elements: {
    userButtonTrigger: {
      '@media (max-width: 767px)': { minWidth: '2.75rem', minHeight: '2.75rem', justifyContent: 'center' },
    },
  },
};

function HeaderUserButton() {
  return (
    <Show when="signed-in">
      <UserButton appearance={USER_BUTTON_APPEARANCE} />
    </Show>
  );
}

export function HeaderRightControls({
  headerVisibility,
  className = '',
}: {
  headerVisibility: HeaderVisibilityState;
  className?: string;
}) {
  const { logout } = useAuth();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const [themeControlMounted, setThemeControlMounted] = useState(false);
  const visibleUserInfo = headerVisibility.userInfo;
  const isLegacyAuthenticated = Boolean(
    visibleUserInfo && visibleUserInfo.plan !== 'guest' && visibleUserInfo.auth_provider !== 'clerk'
  );

  const handleLogout = () => {
    logout();
    router.push('/workspace');
  };

  useEffect(() => {
    setThemeControlMounted(true);
  }, []);

  const renderedTheme = themeControlMounted ? theme : 'dark';

  return (
    <div className={`flex h-11 items-center gap-1.5 md:gap-2 ${className}`}>
      <div className="hidden md:block">
        <LanguageSwitcher />
      </div>

      <button
        onClick={toggleTheme}
        aria-label={renderedTheme === 'dark' ? t('theme_dark') : t('theme_light')}
        className="hidden h-11 w-11 items-center justify-center rounded-control text-ink-muted transition-colors hover:text-gold md:flex"
      >
        {renderedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
      </button>

      {headerVisibility.showAuthenticatedControls ? (
        <div className="flex items-center gap-1.5 md:gap-1 lg:gap-3">
          <span className="hidden sm:flex items-center gap-1.5 text-sm">
            <span className={`font-medium ${planColor(visibleUserInfo!.plan)}`}>
              {visibleUserInfo!.plan === 'guest' ? t('plan_guest_label') : planLabel(visibleUserInfo!.plan)}
            </span>
          </span>
          <NotificationBell />
          <div className="hidden md:block">
            <QuickLinksMenu onLogout={isLegacyAuthenticated ? handleLogout : undefined} />
          </div>

          {isLegacyAuthenticated ? (
            <>
              <HeaderUserButton />
              <button
                onClick={handleLogout}
                className="hidden min-h-11 items-center whitespace-nowrap text-sm text-ink-subtle transition-colors hover:text-ink lg:inline-flex"
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <HeaderAuthButtons staleSession />
              <HeaderUserButton />
            </>
          )}
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <QuickLinksMenu />
          </div>
          <HeaderAuthButtons />
          <HeaderUserButton />
        </>
      )}

      <div className="md:hidden">
        <QuickLinksMenu variant="mobile" onLogout={isLegacyAuthenticated ? handleLogout : undefined} />
      </div>
    </div>
  );
}
