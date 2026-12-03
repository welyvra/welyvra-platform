import { Button } from '@/components/ui/Button';
import { getTranslations } from '@/services/locale';
import { login } from '../actions';

const LINES = [14, 44, 74, 104, 134, 164, 194, 224];

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; expired?: string }>;
}) {
  const { t } = await getTranslations();
  const { error, expired } = await searchParams;
  return (
    <div className="mx-auto mt-6 max-w-5xl md:mt-16">
      <div className="grid items-center gap-x-0 gap-y-8 md:grid-cols-[1fr_24rem]">
        <div>
          <p className="text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
            {t('Payments move. Records match.')}
          </p>
          <svg
            viewBox="0 0 600 240"
            preserveAspectRatio="none"
            fill="none"
            className="mt-8 h-28 w-full md:h-60"
            aria-hidden="true"
          >
            {LINES.map((y, i) => (
              <path
                key={y}
                d={`M0 ${y}C220 ${y} 260 120 420 120L600 120`}
                pathLength={1}
                strokeDasharray="1"
                stroke="var(--color-mint)"
                strokeWidth="1.5"
                strokeOpacity="0.6"
                className="animate-draw"
                style={{ animationDelay: `${i * 50}ms` }}
              />
            ))}
          </svg>
        </div>
        <div className="rounded-2xl border border-slate-2 bg-panel p-6">
          <h1 className="font-display text-2xl font-semibold">{t('Sign in')}</h1>
          <p className="mt-1.5 text-sm text-muted">
            {t(
              'Paste an API key. It is stored in an httpOnly cookie on this server and never sent to your browser scripts.',
            )}
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {t('That does not look like a Welyvra API key.')}
            </p>
          )}
          {expired && (
            <p role="alert" className="mt-3 text-sm text-warning">
              {t('Your key was rejected. Sign in again.')}
            </p>
          )}
          <form action={login} className="mt-5 space-y-3">
            <label htmlFor="apiKey" className="block text-sm text-muted">
              {t('API key')}
            </label>
            <input
              id="apiKey"
              name="apiKey"
              type="password"
              autoComplete="off"
              required
              className="w-full rounded-lg border border-slate-2 bg-midnight px-3 py-2.5 font-mono text-sm"
              placeholder="wlv_…"
            />
            <Button className="w-full py-2.5">{t('Continue')}</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
