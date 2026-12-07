"use client";

import { useState } from "react";
import Image from "next/image";
import { Film, BookOpen, Users, Star } from "lucide-react";
import type { PublicMediaEntry } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EntryDetailDialog } from "@/components/tracking/entry-detail-dialog";
import { cn } from "@/lib/utils";

interface PopularTitle {
  title: string;
  imageUrl: string | null;
  count: number;
  entry: PublicMediaEntry | null;
}

interface PopularTitlesProps {
  title: string;
  mediaType: "anime" | "manga";
  entries: PopularTitle[];
}

function getRankClass(rank: number) {
  if (rank === 1) return "bg-amber-400 text-slate-950";
  if (rank === 2) return "bg-slate-300 text-slate-950";
  if (rank === 3) return "bg-amber-600 text-white";
  return "bg-black/75 text-white";
}

export function PopularTitles({ title, mediaType, entries }: PopularTitlesProps) {
  const [selectedEntry, setSelectedEntry] = useState<PublicMediaEntry | null>(
    null
  );

  if (entries.length === 0) return null;

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
          {mediaType === "anime" ? (
            <Film className="h-4 w-4 text-anime-sky" />
          ) : (
            <BookOpen className="h-4 w-4 text-manga-indigo" />
          )}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
          {entries.map((entry, i) => (
            <button
              key={`${entry.title}-${i}`}
              type="button"
              className="group overflow-hidden rounded-xl border border-border/50 bg-card text-left transition-colors hover:border-primary/50 cursor-pointer"
              onClick={() => entry.entry && setSelectedEntry(entry.entry)}
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted">
                {entry.imageUrl ? (
                  <Image
                    src={entry.imageUrl}
                    alt={entry.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, 20vw"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    {mediaType === "anime" ? (
                      <Film className="h-6 w-6 text-muted-foreground" />
                    ) : (
                      <BookOpen className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                )}

                <span
                  className={cn(
                    "absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-black shadow",
                    getRankClass(i + 1)
                  )}
                >
                  #{i + 1}
                </span>

                {entry.entry?.malScore != null && entry.entry.malScore > 0 && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 backdrop-blur-sm">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    {entry.entry.malScore}
                  </span>
                )}
              </div>

              <div className="p-2.5">
                <p className="line-clamp-2 text-xs font-semibold leading-snug">
                  {entry.title}
                </p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <Users className="h-3 w-3" />
                  {entry.count} {entry.count === 1 ? "user" : "users"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </CardContent>

      <EntryDetailDialog
        entry={selectedEntry}
        type={mediaType}
        open={!!selectedEntry}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
      />
    </Card>
  );
}
