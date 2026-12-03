'use client';
import { createContext, useContext } from 'react';
import { DEFAULT_LOCALE, type Locale, translator } from '@/lib/i18n';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useTranslations() {
  return translator(useContext(LocaleContext));
}
