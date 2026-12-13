import type React from "react";

export interface CompareEntry {
  label: string;
  tag: string;
  ms: number;
  detail?: string;
  accent?: boolean;
}

interface MetricCompareProps {
  entries: CompareEntry[];
  winnerText?: string;
  speedup?: number;
}

const MetricCompare: React.FC<MetricCompareProps> = ({
  entries,
  winnerText,
  speedup,
}) => {
  const maxMs = Math.max(...entries.map((e) => e.ms), 0.001);

  return (
    <div className="space-y-4">
      <div
        className={`grid grid-cols-1 gap-4 ${
          entries.length === 2 && speedup !== undefined
            ? "md:grid-cols-3"
            : entries.length === 3
              ? "md:grid-cols-3"
              : "md:grid-cols-2"
        }`}
      >
        {entries.map((entry) => (
          <div
            key={entry.label}
            className="border-2 border-border bg-secondary-background p-5 shadow-shadow flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-widest text-foreground/60">
                {entry.label}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/40">
                {entry.tag}
              </span>
            </div>
            <div className="font-heading text-3xl sm:text-4xl leading-none">
              {entry.ms < 10
                ? `${entry.ms.toFixed(2)}ms`
                : `${entry.ms.toFixed(1)}ms`}
            </div>
            {entry.detail && (
              <p className="font-mono text-[11px] text-foreground/50">
                {entry.detail}
              </p>
            )}
          </div>
        ))}

        {speedup !== undefined && (
          <div className="border-2 border-border bg-main text-main-foreground p-5 shadow-shadow flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-widest opacity-80">
                Ratio
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider opacity-70">
                {winnerText ?? (speedup >= 1 ? "WASM faster" : "JS faster")}
              </span>
            </div>
            <div className="font-heading text-3xl sm:text-4xl leading-none">
              {speedup >= 1
                ? `${speedup.toFixed(2)}×`
                : `${(1 / speedup).toFixed(2)}×`}
            </div>
            <p className="font-mono text-[11px] opacity-80">
              {speedup >= 1 ? "WASM speedup over JS" : "JS faster than WASM"}
            </p>
          </div>
        )}
      </div>

      <div className="border-2 border-border bg-secondary-background p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-foreground/50">
            Relative Time (shorter is faster)
          </span>
        </div>
        <div className="space-y-2.5">
          {entries.map((entry) => (
            <div
              key={entry.label}
              className="grid grid-cols-[120px_1fr_72px] items-center gap-3"
            >
              <span className="font-mono text-xs truncate text-foreground/70">
                {entry.label}
              </span>
              <div className="h-5 border-2 border-border bg-background overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    entry.accent ? "bg-main" : "bg-foreground"
                  }`}
                  style={{ width: `${Math.max(2, (entry.ms / maxMs) * 100)}%` }}
                />
              </div>
              <span className="font-mono text-xs text-right tabular-nums">
                {entry.ms < 10
                  ? `${entry.ms.toFixed(2)}ms`
                  : `${entry.ms.toFixed(1)}ms`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MetricCompare;
