import type { TrackingStats } from "@/types";

interface TrackingStatsBarProps {
  stats: TrackingStats;
  type: "anime" | "manga";
}

export function TrackingStatsBar({ stats, type }: TrackingStatsBarProps) {
  const activeLabel = type === "anime" ? "Watching" : "Reading";
  const planLabel = type === "anime" ? "Plan to Watch" : "Plan to Read";
  const total = Math.max(stats.total, 1);

  const segments = [
    {
      label: activeLabel,
      count: stats.watching,
      barClass: type === "anime" ? "bg-emerald-500" : "bg-manga-indigo",
      dotClass: type === "anime" ? "bg-emerald-500" : "bg-manga-indigo",
    },
    {
      label: "Completed",
      count: stats.completed,
      barClass: "bg-anime-sky",
      dotClass: "bg-anime-sky",
    },
    {
      label: "On Hold",
      count: stats.onHold,
      barClass: "bg-amber-500",
      dotClass: "bg-amber-500",
    },
    {
      label: "Dropped",
      count: stats.dropped,
      barClass: "bg-rose-500",
      dotClass: "bg-rose-500",
    },
    {
      label: planLabel,
      count: stats.planTo,
      barClass: "bg-muted-foreground/40",
      dotClass: "bg-muted-foreground/50",
    },
  ];

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold">
          {type === "anime" ? "Anime" : "Manga"} Library{" "}
          <span className="font-mono text-muted-foreground tabular-nums">
            ({stats.total} titles • {stats.totalProgress.toLocaleString()}{" "}
            {type === "anime" ? "eps" : "ch"})
          </span>
        </span>
        <span className="rounded-md bg-score-gold/15 px-2 py-0.5 font-mono font-bold text-score-gold tabular-nums">
          Mean Score: {stats.avgScore?.toFixed(1) ?? "—"}
        </span>
      </div>

      {/* Stacked Proportion Bar */}
      <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
        {stats.total > 0 &&
          segments.map(
            (seg) =>
              seg.count > 0 && (
                <div
                  key={seg.label}
                  className={seg.barClass}
                  style={{ width: `${(seg.count / total) * 100}%` }}
                  title={`${seg.label}: ${seg.count}`}
                />
              )
          )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        {segments.map((seg) => (
          <span key={seg.label} className="inline-flex items-center gap-1.5 tabular-nums">
            <span className={`h-2 w-2 rounded-full ${seg.dotClass}`} />
            <span>{seg.label}</span>
            <span className="font-mono font-semibold text-foreground">{seg.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
