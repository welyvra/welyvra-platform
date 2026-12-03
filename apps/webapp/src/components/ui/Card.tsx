// Adapted from Akkuea (MIT, Copyright (c) Acachete Labs), apps/webapp/src/components/ui/Card.tsx:
// Welyvra tokens, no animation library.
import { cn } from '@/lib/cn';

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn('rounded-xl border border-slate-2 bg-panel p-5', className)} {...props}>
      {children}
    </section>
  );
}

export function CardTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <h2 className={cn('text-sm font-semibold text-white', className)}>{children}</h2>;
}
