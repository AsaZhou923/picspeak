'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Camera, LayoutGrid, Repeat2, Target, Wand2 } from 'lucide-react';
import { usePracticeEnabled } from '@/features/practice/usePracticeEnabled';
import { useI18n } from '@/lib/i18n';
import { getRetakeCoachCopy } from '@/lib/retake-coach-copy';

/**
 * The fixed bottom tabs, shared by the app and marketing headers so the five
 * destinations keep one order and one appearance on every page.
 */
export default function MobileTabBar() {
  const pathname = usePathname();
  const practiceEnabled = usePracticeEnabled();
  const { t, locale } = useI18n();

  const tabs = [
    { href: '/workspace', label: t('nav_critique'), icon: Camera },
    { href: '/gallery', label: t('nav_gallery'), icon: LayoutGrid },
    { href: '/retake', label: getRetakeCoachCopy(locale).navShort, icon: Repeat2 },
    { href: '/generate', label: t('nav_generate_short'), icon: Wand2 },
    ...(practiceEnabled === true ? [{ href: '/account/practice', label: t('nav_practice'), icon: Target }] : []),
  ];

  return (
    <div className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-border-subtle bg-surface px-1 pb-[env(safe-area-inset-bottom)]">
      <nav aria-label={t('nav_primary_label')} className="flex items-stretch">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || Boolean(pathname?.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[3.5rem] min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[12px] leading-4 transition-colors duration-200 focus-visible:-outline-offset-2 ${
                active
                  ? 'font-semibold text-gold before:absolute before:top-0 before:h-0.5 before:w-8 before:rounded-full before:bg-gold'
                  : 'font-medium text-ink-subtle hover:text-ink-muted active:text-ink'
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="whitespace-nowrap">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
