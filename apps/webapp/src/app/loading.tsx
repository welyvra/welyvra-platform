'use client';
import { useTranslations } from '@/components/LocaleProvider';

export default function Loading() {
  const { t } = useTranslations();
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{t('Loading…')}</span>
      <div className="h-8 w-48 animate-pulse rounded bg-slate" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-slate" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-slate" />
    </div>
  );
}
