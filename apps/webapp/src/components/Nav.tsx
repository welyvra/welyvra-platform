'use client';
import {
  AtSign,
  BookOpen,
  FileWarning,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/app/actions';
import { useTranslations } from './LocaleProvider';
import { SlidingMarker, useSlidingMarker } from './ui/SlidingMarker';

const items = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/deposits', label: 'Deposits', icon: Wallet },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/deposit-addresses', label: 'Deposit addresses', icon: AtSign },
  { href: '/reconciliation', label: 'Reconciliation', icon: ListChecks },
  { href: '/cases', label: 'Cases', icon: FileWarning },
  { href: '/audit', label: 'Audit log', icon: BookOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

/** Nothing to navigate before signing in. */
export function Sidebar() {
  const { t } = useTranslations();
  const pathname = usePathname();
  if (pathname === '/login') return null;
  return (
    <aside className="flex shrink-0 flex-col gap-5 md:sticky md:top-6 md:h-fit md:w-56">
      <Nav pathname={pathname} />
      <div className="flex items-center justify-between gap-3 md:flex-col md:items-start md:px-3">
        <form action={logout}>
          <button className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-white">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t('Sign out')}
          </button>
        </form>
        <p className="text-xs text-muted">{t('Pre-alpha. Testnet only.')}</p>
      </div>
    </aside>
  );
}

function Nav({ pathname }: { pathname: string }) {
  const { locale, t } = useTranslations();
  const { ref, box } = useSlidingMarker<HTMLElement>(`${pathname}:${locale}`);
  return (
    <nav
      ref={ref}
      aria-label={t('Main')}
      className="relative flex gap-1 overflow-x-auto md:flex-col md:overflow-visible"
    >
      <SlidingMarker box={box} variant="pill" />
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className="group relative flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-muted transition-colors duration-150 hover:text-white aria-[current=page]:text-white"
          >
            <Icon className="h-4 w-4 group-aria-[current=page]:text-iris" aria-hidden="true" />
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
