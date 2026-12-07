"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { staggerContainer, fadeIn, getReducedMotionVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ScoreDistributionChartProps {
  scores: (number | null)[];
}

function getColumnColor(score: number) {
  if (score >= 9) return "bg-score-gold";
  if (score >= 7) return "bg-emerald-500";
  if (score >= 5) return "bg-amber-500";
  return "bg-rose-500";
}

export function ScoreDistributionChart({ scores }: ScoreDistributionChartProps) {
  const shouldReduceMotion = useReducedMotion();

  const { distribution, avgScore, totalRated } = useMemo(() => {
    const counts = Array.from({ length: 10 }, () => 0);
    let sum = 0;
    let total = 0;
    for (const score of scores) {
      if (score !== null && score >= 1 && score <= 10) {
        counts[score - 1]++;
        sum += score;
        total++;
      }
    }
    return {
      distribution: counts,
      avgScore: total > 0 ? sum / total : null,
      totalRated: total,
    };
  }, [scores]);

  const maxCount = Math.max(...distribution, 1);

  if (totalRated === 0) {
    return (
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-primary" />
            Score Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-4 text-center text-sm text-muted-foreground">
            No ratings yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  const containerVariants = shouldReduceMotion
    ? getReducedMotionVariants(staggerContainer)
    : staggerContainer;
  const itemVariants = shouldReduceMotion ? getReducedMotionVariants(fadeIn) : fadeIn;

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4 text-primary" />
          Score Distribution
        </CardTitle>
        {avgScore !== null && (
          <span className="rounded-md bg-score-gold/15 px-2 py-0.5 font-mono text-xs font-bold text-score-gold tabular-nums">
            Avg {avgScore.toFixed(1)}
          </span>
        )}
      </CardHeader>
      <CardContent>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex h-36 items-end justify-between gap-1.5 pt-4"
        >
          {distribution.map((count, i) => {
            const score = i + 1;
            const heightPct =
              count === 0 ? 6 : Math.max(14, Math.round((count / maxCount) * 100));
            return (
              <motion.div
                key={score}
                variants={itemVariants}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`Score ${score}: ${count} titles`}
              >
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {count > 0 ? count : ""}
                </span>
                <div
                  className={cn(
                    "w-full rounded-t-md transition-all duration-300",
                    count > 0 ? getColumnColor(score) : "bg-muted/60"
                  )}
                  style={{ height: `${heightPct}%` }}
                />
                <span className="font-mono text-[11px] font-bold tabular-nums">
                  {score}
                </span>
              </motion.div>
            );
          })}
        </motion.div>
      </CardContent>
    </Card>
  );
}
