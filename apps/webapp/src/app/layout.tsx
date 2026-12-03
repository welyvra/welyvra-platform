import type { Metadata } from 'next';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LocaleProvider } from '@/components/LocaleProvider';
import { Nav, Wordmark } from '@/components/Nav';
import { getTranslations } from '@/services/locale';
import { logout } from './actions';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslations();
  return { title: 'Welyvra', description: t('Payments move. Records match.') };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getTranslations();
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-midnight font-sans text-white antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-iris focus:px-3 focus:py-2 focus:text-midnight"
        >
          {t('Skip to content')}
        </a>
        <header className="border-b border-slate-2">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
            <Wordmark />
            <LanguageSwitcher />
          </div>
        </header>
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row md:px-6">
          <aside className="flex shrink-0 flex-col gap-6 md:w-52">
            <Nav />
            <form action={logout}>
              <button className="text-xs text-muted hover:text-white">{t('Sign out')}</button>
            </form>
            <p className="text-[11px] leading-relaxed text-muted">
              {t('Pre-alpha. Testnet only.')}
            </p>
          </aside>
          <main id="main" className="min-w-0 flex-1">
            <LocaleProvider locale={locale}>{children}</LocaleProvider>
          </main>
        </div>
      </body>
    </html>
  );
}
