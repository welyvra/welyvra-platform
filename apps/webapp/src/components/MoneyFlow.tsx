import Link from 'next/link';
import { FLOW, buildFlow } from '@/lib/flow';
import { shortAddress } from '@/lib/format';
import type { Deposit } from '@/services/api';
import { getTranslations } from '@/services/locale';

/** The one drawing that explains the product: many deposits gathered into one orderly line. */
export async function MoneyFlow({
  deposits,
  names,
  unattributed,
}: {
  deposits: Deposit[];
  names: Map<string, string>;
  unattributed: string;
}) {
  const { t } = await getTranslations();
  const { lines, groups } = buildFlow(deposits);
  const attributed = deposits.filter((d) => d.status === 'attributed').length;
  const pending = unattributed !== '0';
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-x-3 md:gap-x-5">
      <div className="flex flex-col justify-center">
        <p className="max-w-20 text-sm text-muted md:max-w-none">{t('Recent deposits')}</p>
        <p
          key={deposits.length}
          className="animate-roll font-display text-4xl font-semibold tabular-nums"
        >
          {deposits.length}
        </p>
        <p className="text-xs text-muted">{t('last 100')}</p>
      </div>
      <div className="relative" style={{ height: FLOW.height }}>
        <svg
          viewBox={`0 0 ${FLOW.width} ${FLOW.height}`}
          preserveAspectRatio="none"
          fill="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {lines.map((l, i) => (
            <g key={l.id} className={l.attributed ? 'stroke-mint' : 'stroke-warning'}>
              <path
                d={l.path}
                pathLength={1}
                strokeDasharray="1"
                strokeWidth="1.5"
                strokeOpacity={l.attributed ? 0.45 : 0.8}
                className="animate-draw"
                style={{ animationDelay: `${i * 40}ms` }}
              />
              <path
                d={l.path}
                pathLength={1}
                strokeDasharray="0.05 2"
                strokeDashoffset="-1"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="animate-travel"
                style={{ animationDelay: `${350 + i * 60}ms` }}
              />
            </g>
          ))}
        </svg>
        {groups.map((g) => (
          <span
            key={g.customerId ?? 'others'}
            style={{ top: g.y }}
            className="absolute left-[48%] hidden max-w-[10rem] -translate-x-1/2 -translate-y-1/2 truncate rounded-full border border-slate-2 bg-midnight px-2.5 py-0.5 text-xs sm:block"
          >
            {g.customerId
              ? (names.get(g.customerId) ?? shortAddress(g.customerId))
              : t('Other customers')}
          </span>
        ))}
      </div>
      <div className="relative min-w-24">
        <div className="absolute left-0 top-[70px] -translate-y-1/2">
          <p className="text-sm text-muted">{t('Attributed')}</p>
          <p
            key={attributed}
            className="animate-roll font-display text-4xl font-semibold tabular-nums text-mint"
          >
            {attributed}
          </p>
        </div>
        <Link
          href={pending ? '/deposits?status=unattributed' : '/deposits'}
          className="absolute left-0 top-[216px] block -translate-y-1/2 rounded-lg hover:underline"
        >
          <span className="block text-sm text-muted">{t('Unattributed')}</span>
          <span
            key={unattributed}
            className={`block animate-roll font-display text-4xl font-semibold tabular-nums ${pending ? 'text-warning' : 'text-muted'}`}
          >
            {unattributed}
          </span>
        </Link>
      </div>
      {deposits.length > FLOW.maxLines && (
        <p className="col-span-3 mt-2 text-xs text-muted">
          {t('The lines show the newest {count} deposits.', { count: FLOW.maxLines })}
        </p>
      )}
    </div>
  );
}
