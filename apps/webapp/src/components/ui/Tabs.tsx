'use client';
import Link from 'next/link';
import { SlidingMarker, useSlidingMarker } from './SlidingMarker';

export function Tabs({
  label,
  items,
  active,
}: {
  label: string;
  items: { href: string; label: string; value: string }[];
  active: string;
}) {
  const { ref, box } = useSlidingMarker<HTMLElement>(
    `${active}:${items.map((i) => i.label).join()}`,
  );
  return (
    <nav
      ref={ref}
      aria-label={label}
      className="relative mb-5 flex max-w-full gap-1 overflow-x-auto border-b border-slate-2 text-sm"
    >
      {items.map((i) => (
        <Link
          key={i.value}
          href={i.href}
          aria-current={i.value === active ? 'page' : undefined}
          className="whitespace-nowrap px-3 py-2.5 text-muted transition-colors first-letter:uppercase hover:text-white aria-[current=page]:text-white inline-block"
        >
          {i.label}
        </Link>
      ))}
      <SlidingMarker box={box} variant="underline" />
    </nav>
  );
}
