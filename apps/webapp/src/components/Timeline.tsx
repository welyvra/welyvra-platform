import { cn } from '@/lib/cn';

export type Step = {
  key: string;
  title: React.ReactNode;
  body?: React.ReactNode;
  state: 'done' | 'waiting' | 'problem';
};

const dot = {
  done: 'bg-mint border-mint',
  waiting: 'bg-midnight border-muted',
  problem: 'bg-warning border-warning',
};

export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                'absolute bottom-0 left-[5px] top-4 w-0.5',
                s.state === 'done' ? 'bg-mint/40' : 'bg-slate-2',
              )}
            />
          )}
          <span
            aria-hidden="true"
            style={{ animationDelay: `${i * 70}ms` }}
            className={cn(
              'relative mt-1 h-3 w-3 shrink-0 animate-stamp rounded-full border-2',
              dot[s.state],
            )}
          />
          <div className="min-w-0 text-sm">
            <p className="font-medium">{s.title}</p>
            {s.body && <div className="mt-0.5 text-muted">{s.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
