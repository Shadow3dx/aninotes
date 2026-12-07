import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  WATCHING:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/35",
  READING:
    "bg-manga-indigo/15 text-manga-indigo border-manga-indigo/35",
  COMPLETED:
    "bg-anime-sky/15 text-anime-sky border-anime-sky/35",
  ON_HOLD:
    "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/35",
  DROPPED:
    "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/35",
  PLAN_TO_WATCH: "bg-muted text-muted-foreground border-border",
  PLAN_TO_READ: "bg-muted text-muted-foreground border-border",
};

const statusLabels: Record<string, string> = {
  WATCHING: "Watching",
  READING: "Reading",
  COMPLETED: "Completed",
  ON_HOLD: "On Hold",
  DROPPED: "Dropped",
  PLAN_TO_WATCH: "Plan to Watch",
  PLAN_TO_READ: "Plan to Read",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[11px] font-semibold",
        statusColors[status] || "",
        className
      )}
    >
      {statusLabels[status] || status}
    </Badge>
  );
}
