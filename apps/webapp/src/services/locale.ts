import 'server-only';
import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale, translator } from '@/lib/i18n';

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Translation functions for server components. Client components use `useTranslations`. */
export async function getTranslations() {
  return translator(await getLocale());
}
