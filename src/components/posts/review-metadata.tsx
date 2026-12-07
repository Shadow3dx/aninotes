import { Tv, BookOpen, Hash } from "lucide-react";
import { RatingDisplay } from "./rating-display";
import { cn } from "@/lib/utils";

interface ReviewMetadataProps {
  reviewType: string;
  animeTitle?: string | null;
  episodeNumber?: number | null;
  season?: string | null;
  mangaTitle?: string | null;
  chapterNumber?: number | null;
  rating: number;
  size?: "sm" | "md";
  showRating?: boolean;
}

export function ReviewMetadata({
  reviewType,
  animeTitle,
  episodeNumber,
  season,
  mangaTitle,
  chapterNumber,
  rating,
  size = "sm",
  showRating = true,
}: ReviewMetadataProps) {
  const isManga = reviewType === "MANGA";
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const textClass = size === "sm" ? "text-xs" : "text-sm";
  const title = isManga ? mangaTitle : animeTitle;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 font-semibold",
          textClass,
          isManga ? "text-manga-indigo" : "text-anime-sky"
        )}
      >
        {isManga ? (
          <BookOpen className={iconClass} />
        ) : (
          <Tv className={iconClass} />
        )}
        <span>{title}</span>
      </span>

      {isManga && chapterNumber != null && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-muted-foreground tabular-nums",
            size === "sm" ? "text-[11px]" : "text-xs"
          )}
        >
          <Hash className="h-3 w-3" />
          Ch. {chapterNumber}
        </span>
      )}

      {!isManga && season && episodeNumber != null && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-muted-foreground tabular-nums",
            size === "sm" ? "text-[11px]" : "text-xs"
          )}
        >
          <Hash className="h-3 w-3" />
          {season} E{episodeNumber}
        </span>
      )}

      {showRating && <RatingDisplay rating={rating} size={size} />}
    </div>
  );
}
