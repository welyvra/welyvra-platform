/** A check that draws itself: used only when something the person did has been confirmed. */
export function CheckMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 8.5 6.5 12 13 4.5"
        pathLength={1}
        strokeDasharray="1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-check"
      />
    </svg>
  );
}
