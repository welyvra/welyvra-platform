import { Languages } from 'lucide-react';
import { setLocale } from '@/app/actions';
import { LOCALES } from '@/lib/i18n';
import { getTranslations } from '@/services/locale';

const NAMES = { en: 'English', es: 'Español' };

export async function LanguageSwitcher() {
  const { locale, t } = await getTranslations();
  return (
    <form
      action={setLocale}
      role="group"
      aria-label={t('Language')}
      className="flex items-center gap-1 rounded-lg border border-slate-2 p-1"
    >
      <Languages className="mx-1 h-4 w-4 text-muted" aria-hidden="true" />
      {LOCALES.map((l) => (
        <button
          key={l}
          name="locale"
          value={l}
          lang={l}
          aria-label={NAMES[l]}
          aria-pressed={l === locale}
          className="rounded px-2 py-1 text-xs font-medium uppercase text-muted hover:text-white aria-pressed:bg-slate-2 aria-pressed:text-white"
        >
          {l}
        </button>
      ))}
    </form>
  );
}
