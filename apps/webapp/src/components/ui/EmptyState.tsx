/** The motif at rest: lines waiting for something to arrive. */
export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <section className="flex flex-col items-start gap-4 border-y border-slate-2 py-12 sm:flex-row sm:items-center sm:gap-8">
      <svg viewBox="0 0 120 60" fill="none" className="h-14 w-28 shrink-0" aria-hidden="true">
        <path
          d="M0 6C50 6 50 30 120 30M0 18C50 18 50 30 120 30M0 30h120M0 42c50 0 50-12 120-12M0 54c50 0 50-24 120-24"
          stroke="var(--color-muted)"
          strokeOpacity="0.5"
          strokeDasharray="3 5"
        />
      </svg>
      <div>
        <p className="font-display text-lg font-semibold">{title}</p>
        {description && <p className="mt-1 max-w-prose text-sm text-muted">{description}</p>}
      </div>
    </section>
  );
}
