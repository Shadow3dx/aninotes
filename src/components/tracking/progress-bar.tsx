import { cn } from "@/lib/utils";

interface ProgressBarProps {
  current: number;
  total: number | null;
  unit?: string;
  status?: string;
  className?: string;
}

function getBarColor(status?: string) {
  switch (status) {
    case "WATCHING":
      return "bg-emerald-500";
    case "READING":
      return "bg-manga-indigo";
    case "COMPLETED":
      return "bg-anime-sky";
    case "ON_HOLD":
      return "bg-amber-500";
    case "DROPPED":
      return "bg-rose-500";
    default:
      return "bg-primary";
  }
}

export function ProgressBar({
  current,
  total,
  unit = "Ep",
  status,
  className,
}: ProgressBarProps) {
  const percentage =
    total && total > 0 ? Math.min(Math.round((current / total) * 100), 100) : 0;
  const label = total ? `${unit} ${current} / ${total}` : `${unit} ${current} / ?`;

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
        <span>{label}</span>
        {total && total > 0 ? <span>{percentage}%</span> : null}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all duration-300", getBarColor(status))}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
