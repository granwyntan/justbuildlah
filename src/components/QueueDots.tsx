interface QueueDotsProps {
  count: number;
  maxDots?: number;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  tone?: 'auto' | 'light' | 'dark';
}

export function QueueDots({
  count,
  maxDots = 10,
  size = 'sm',
  showLabel = true,
  tone = 'auto',
}: QueueDotsProps) {
  const safeCount = Math.max(0, count);
  const shown = Math.min(safeCount, maxDots);
  const overflow = Math.max(0, safeCount - maxDots);

  const dotSize =
    size === 'xs'
      ? 'h-1.5 w-1.5'
      : size === 'md'
        ? 'h-2.5 w-2.5'
        : 'h-2 w-2';

  const colorClass =
    safeCount >= 6
      ? 'bg-red-400'
      : safeCount >= 3
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const textClass =
    tone === 'light'
      ? 'text-stone-600'
      : tone === 'dark'
        ? 'text-stone-300'
        : 'text-stone-400';

  return (
    <div
      className="inline-flex items-center gap-1"
      title={`${safeCount} ${safeCount === 1 ? 'person' : 'people'} in queue`}
      aria-label={`${safeCount} people in queue`}
    >
      {safeCount === 0 ? (
        <span className={`font-mono-tabular text-[11px] ${textClass}`}>No queue</span>
      ) : (
        <>
          <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
            {Array.from({ length: shown }).map((_, idx) => (
              <span
                key={idx}
                className={`${dotSize} rounded-full ${colorClass} shrink-0`}
              />
            ))}
          </span>
          {overflow > 0 && (
            <span className={`font-mono-tabular text-[10px] font-bold ${textClass}`}>
              +{overflow}
            </span>
          )}
          {showLabel && (
            <span className={`font-mono-tabular text-[11px] font-semibold ml-0.5 ${textClass}`}>
              {safeCount}
            </span>
          )}
        </>
      )}
    </div>
  );
}
