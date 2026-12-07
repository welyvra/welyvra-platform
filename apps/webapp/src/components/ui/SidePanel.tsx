'use client';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef } from 'react';
import { useTranslations } from '@/components/LocaleProvider';

/** Non-modal details panel. Its state lives in the URL, so it can be shared and works with Back. */
export function SidePanel({
  title,
  closeHref,
  children,
}: {
  title: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslations();
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  useEffect(() => {
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') router.push(closeHref, { scroll: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeHref, router]);
  return (
    <aside
      aria-labelledby={headingId}
      className="fixed inset-y-0 right-0 z-20 w-full max-w-md animate-panel overflow-y-auto border-l border-slate-2 bg-panel p-6 shadow-[-24px_0_48px_rgb(4_6_14/0.5)]"
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <h2
          ref={heading}
          id={headingId}
          tabIndex={-1}
          className="font-display text-2xl font-semibold tabular-nums outline-none"
        >
          {title}
        </h2>
        <Link
          href={closeHref}
          scroll={false}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted hover:bg-slate hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          {t('Close')}
        </Link>
      </div>
      {children}
    </aside>
  );
}
