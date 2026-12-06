import { cn } from '@/lib/cn';
import type { MessageKey } from '@/lib/i18n';
import { getTranslations } from '@/services/locale';

export async function Table({
  caption,
  head,
  children,
}: {
  caption: MessageKey;
  head: MessageKey[];
  children: React.ReactNode;
}) {
  const { t } = await getTranslations();
  return (
    // Focusable and named so keyboard users can scroll it sideways on narrow screens.
    <div
      tabIndex={0}
      role="region"
      aria-label={t(caption)}
      className="overflow-x-auto rounded-xl border border-slate-2"
    >
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{t(caption)}</caption>
        <thead className="bg-panel text-xs text-muted">
          <tr>
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className={cn('px-4 py-3 font-medium', h === 'Amount' && 'text-right')}
              >
                {t(h)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-2 [&>tr]:transition-colors [&>tr:hover]:bg-slate/40">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export const Td = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>
);

export const Mono = ({ children, title }: { children: React.ReactNode; title?: string }) => (
  <span className="font-mono text-xs text-muted" title={title}>
    {children}
  </span>
);
