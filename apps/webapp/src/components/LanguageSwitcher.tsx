import { Languages } from 'lucide-react';
import { setLocale } from '@/app/actions';
import { LOCALES } from '@/lib/i18n';
import { getTranslations } from '@/services/locale';

const NAMES = { en: 'English', es: 'Español' };

export async function LanguageSwitcher() {
  const { locale, t } = await getTranslations();
  return (
    <form action={setLocale}>
      <fieldset className="flex items-center gap-1 rounded-lg border border-slate-2 p-1">
        <legend className="sr-only">{t('Language')}</legend>
        <Languages className="mx-1 h-4 w-4 text-muted" aria-hidden="true" />
        {LOCALES.map((l) => (
          // Visible "EN" stays part of the accessible name ("EN English"), so voice control finds it.
          <button
            key={l}
            name="locale"
            value={l}
            lang={l}
            aria-pressed={l === locale}
            className="min-h-6 min-w-6 rounded px-2 py-1 text-xs font-medium text-muted hover:text-white aria-pressed:bg-slate-2 aria-pressed:text-white"
          >
            {l.toUpperCase()}
            <span className="sr-only"> {NAMES[l]}</span>
          </button>
        ))}
      </fieldset>
    </form>
  );
}
