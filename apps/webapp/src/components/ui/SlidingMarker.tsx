'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

type Box = { x: number; y: number; w: number; h: number };
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Measures the `aria-current` child so one marker can slide between links. */
export function useSlidingMarker<T extends HTMLElement>(dependency: string) {
  const ref = useRef<T>(null);
  const [box, setBox] = useState<Box | null>(null);
  useBrowserLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelector<HTMLElement>('[aria-current=page]');
      setBox(
        el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null,
      );
    };
    measure();
    // Keep the current item in view when the list scrolls sideways (phones).
    const el = root.querySelector<HTMLElement>('[aria-current=page]');
    if (el && root.scrollWidth > root.clientWidth)
      root.scrollLeft = el.offsetLeft - (root.clientWidth - el.offsetWidth) / 2;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [dependency]);
  return { ref, box };
}

export function SlidingMarker({
  box,
  variant,
}: {
  box: Box | null;
  variant: 'underline' | 'pill';
}) {
  if (!box) return null;
  const underline = variant === 'underline';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute left-0 top-0 transition-transform duration-250 ease-settle',
        underline ? 'h-0.5 origin-left bg-iris' : 'rounded-lg bg-slate',
      )}
      style={
        underline
          ? {
              width: 1,
              transform: `translate(${box.x}px, ${box.y + box.h - 2}px) scaleX(${box.w})`,
            }
          : { width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }
      }
    />
  );
}
