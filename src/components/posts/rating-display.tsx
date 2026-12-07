import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingDisplayProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  variant?: "badge" | "crest" | "stamp";
  className?: string;
}

function getTierStyles(rating: number) {
  if (rating >= 9) {
    return {
      badge: "bg-score-gold/15 text-score-gold border-score-gold/40",
      crest: "border-amber-400/60 bg-black/80 text-amber-300",
      stamp: "border-score-gold/70 bg-score-gold/10 text-score-gold",
      label: "Masterpiece",
    };
  }
  if (rating >= 7) {
    return {
      badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/35",
      crest: "border-emerald-400/50 bg-black/80 text-emerald-300",
      stamp: "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      label: "Recommended",
    };
  }
  if (rating >= 5) {
    return {
      badge: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/35",
      crest: "border-amber-400/40 bg-black/80 text-amber-200",
      stamp: "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400",
      label: "Mixed",
    };
  }
  return {
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/35",
    crest: "border-rose-400/40 bg-black/80 text-rose-300",
    stamp: "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    label: "Skip",
  };
}

export function RatingDisplay({
  rating,
  size = "sm",
  variant = "badge",
  className,
}: RatingDisplayProps) {
  const tier = getTierStyles(rating);

  if (variant === "crest") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border font-mono font-extrabold tabular-nums backdrop-blur-md",
          tier.crest,
          size === "sm"
            ? "px-2 py-0.5 text-xs"
            : size === "lg"
              ? "px-3 py-1.5 text-base"
              : "px-2.5 py-1 text-sm",
          className
        )}
      >
        <Star className={cn("fill-current", size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5")} />
        <span>{rating}</span>
        <span className="text-[0.75em] opacity-70">/10</span>
      </span>
    );
  }

  if (variant === "stamp") {
    return (
      <div
        className={cn(
          "inline-flex flex-col items-center justify-center rounded-xl border-2 px-3.5 py-1.5 text-center",
          tier.stamp,
          className
        )}
      >
        <span className="font-mono text-xl font-black leading-none tabular-nums">
          {rating}/10
        </span>
        <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-widest">
          {tier.label}
        </span>
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border font-mono font-bold tabular-nums",
        tier.badge,
        size === "sm"
          ? "h-6 min-w-[2.25rem] px-1.5 text-xs"
          : size === "lg"
            ? "h-9 px-3 text-base"
            : "h-7 min-w-[2.75rem] px-2 text-xs",
        className
      )}
    >
      <Star className="h-3 w-3 fill-current" />
      {rating}/10
    </span>
  );
}
