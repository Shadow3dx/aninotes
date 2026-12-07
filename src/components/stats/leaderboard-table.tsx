import Link from "next/link";
import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  username: string;
  name: string;
  image: string | null;
  value: number;
}

interface LeaderboardTableProps {
  title: string;
  entries: LeaderboardEntry[];
  valueLabel: string;
  currentUsername?: string;
}

function getRankDisplay(index: number) {
  if (index === 0) return "🥇";
  if (index === 1) return "🥈";
  if (index === 2) return "🥉";
  return `#${index + 1}`;
}

export function LeaderboardTable({
  title,
  entries,
  valueLabel,
  currentUsername,
}: LeaderboardTableProps) {
  if (entries.length === 0) return null;

  const maxVal = Math.max(...entries.map((e) => e.value), 1);

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
          <Trophy className="h-4 w-4 text-score-gold" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {entries.map((entry, i) => {
            const pct = Math.max(8, Math.round((entry.value / maxVal) * 100));
            const isMe = !!currentUsername && entry.username === currentUsername;

            return (
              <Link
                key={entry.username}
                href={`/profile/${entry.username}`}
                className={cn(
                  "relative flex items-center gap-3 overflow-hidden rounded-lg border p-2.5 transition-colors hover:border-primary/40",
                  isMe
                    ? "border-primary/60 bg-primary/5"
                    : "border-border/40 bg-muted/20"
                )}
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 left-0 transition-all",
                    isMe ? "bg-primary/15" : "bg-anime-sky/10"
                  )}
                  style={{ width: `${pct}%` }}
                />

                <span className="relative w-6 text-center font-mono text-sm font-bold text-muted-foreground">
                  {getRankDisplay(i)}
                </span>
                <UserAvatar
                  name={entry.name}
                  image={entry.image}
                  size="sm"
                  className="relative"
                />
                <div className="relative min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold">{entry.name}</p>
                    {isMe && (
                      <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-primary-foreground">
                        YOU
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    @{entry.username}
                  </p>
                </div>
                <span className="relative font-mono text-xs font-bold text-primary tabular-nums">
                  {entry.value.toLocaleString()} {valueLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
