import { useMemo } from 'react';

interface TrialQrCodeProps {
  seedText: string;
  size?: number;
  accentColor?: string;
}

export function TrialQrCode({
  seedText,
  size = 128,
  accentColor = '#9333ea',
}: TrialQrCodeProps) {
  const cells = useMemo(() => {
    const grid = 21;
    const matrix: boolean[][] = Array.from({ length: grid }, () =>
      Array(grid).fill(false)
    );

    const drawFinder = (ox: number, oy: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[oy + r][ox + c] = border || core;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(grid - 7, 0);
    drawFinder(0, grid - 7);

    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= grid - 8;
        const inBottomLeft = r >= grid - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        hash ^= (r * 31 + c * 17) >>> 0;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash & 1) === 1;
      }
    }

    return matrix;
  }, [seedText]);

  const grid = cells.length;

  return (
    <div
      className="inline-flex flex-col items-center rounded-xl border border-stone-200 bg-white p-2.5 shadow-sm"
      aria-label={`Simulated PayNow QR code for ${seedText}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${grid} ${grid}`}
        shapeRendering="crispEdges"
      >
        <rect width={grid} height={grid} fill="#ffffff" />
        {cells.map((row, r) =>
          row.map((on, c) =>
            on ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill={r >= 8 && r <= 12 && c >= 8 && c <= 12 ? accentColor : '#18181b'}
              />
            ) : null
          )
        )}
      </svg>
      <span className="mt-1.5 font-mono-tabular text-[10px] font-medium text-stone-500">
        TRIAL PAYNOW · UNLINKED
      </span>
    </div>
  );
}
