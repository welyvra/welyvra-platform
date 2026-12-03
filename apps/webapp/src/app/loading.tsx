'use client';
import { useTranslations } from '@/components/LocaleProvider';

export default function Loading() {
  const { t } = useTranslations();
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{t('Loading…')}</span>
      <div className="h-9 w-56 rounded-lg bg-slate/70" />
      <div className="h-4 w-80 max-w-full rounded bg-slate/50" />
      <div className="h-72 rounded-xl bg-panel" />
    </div>
  );
}
