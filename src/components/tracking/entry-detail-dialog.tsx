"use client";

import Image from "next/image";
import type { AnimeEntry, MangaEntry } from "@prisma/client";
import type { PublicMediaEntry } from "@/types";
import {
  Film,
  BookOpen,
  Star,
  Tv,
  Hash,
  Clock,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "./status-badge";

interface EntryDetailDialogProps {
  entry: AnimeEntry | MangaEntry | PublicMediaEntry | null;
  type: "anime" | "manga";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EntryDetailDialog({
  entry,
  type,
  open,
  onOpenChange,
}: EntryDetailDialogProps) {
  if (!entry) return null;

  const isAnime = type === "anime";
  const isPersonalEntry = "status" in entry;
  const animeEntry = isAnime ? (entry as AnimeEntry | PublicMediaEntry) : null;
  const mangaEntry = !isAnime ? (entry as MangaEntry | PublicMediaEntry) : null;

  const personalAnime = isPersonalEntry && isAnime ? (entry as AnimeEntry) : null;
  const personalManga = isPersonalEntry && !isAnime ? (entry as MangaEntry) : null;

  const progress = personalAnime
    ? `${personalAnime.episodesWatched}${personalAnime.totalEpisodes ? ` / ${personalAnime.totalEpisodes}` : ""} episodes`
    : personalManga
      ? `${personalManga.chaptersRead}${personalManga.totalChapters ? ` / ${personalManga.totalChapters}` : ""} chapters`
      : null;

  const volumeInfo = personalManga?.volumesRead
    ? `${personalManga.volumesRead}${personalManga.totalVolumes ? ` / ${personalManga.totalVolumes}` : ""} volumes`
    : null;

  const totalCountInfo = !isPersonalEntry
    ? isAnime
      ? animeEntry?.totalEpisodes
        ? `${animeEntry.totalEpisodes} episodes`
        : null
      : mangaEntry?.totalChapters
        ? `${mangaEntry.totalChapters} chapters`
        : null
    : null;

  const statusText = isAnime ? animeEntry!.airingStatus : mangaEntry!.publishingStatus;
  const personalScore = isPersonalEntry ? (entry as AnimeEntry | MangaEntry).score : null;
  const personalNotes = isPersonalEntry ? (entry as AnimeEntry | MangaEntry).notes : null;
  const malUrl = `https://myanimelist.net/${type}/${entry.malId}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto p-0 sm:max-w-2xl">
        {/* Blurred Cover Backdrop */}
        <div className="relative h-28 overflow-hidden rounded-t-lg bg-muted">
          {entry.imageUrl && (
            <Image
              src={entry.imageUrl}
              alt=""
              fill
              className="scale-110 object-cover blur-xl brightness-50"
              sizes="640px"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        </div>

        <div className="-mt-12 space-y-4 px-6 pb-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-extrabold">
              {isAnime ? (
                <Tv className="h-4 w-4 shrink-0 text-anime-sky" />
              ) : (
                <BookOpen className="h-4 w-4 shrink-0 text-manga-indigo" />
              )}
              <span>{entry.title}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-5 sm:grid-cols-[170px_1fr]">
            {/* Cover Image */}
            <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-border/60 bg-muted shadow-md">
              {entry.imageUrl ? (
                <Image
                  src={entry.imageUrl}
                  alt={entry.title}
                  fill
                  className="object-cover"
                  sizes="170px"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  {isAnime ? (
                    <Film className="h-12 w-12 text-muted-foreground" />
                  ) : (
                    <BookOpen className="h-12 w-12 text-muted-foreground" />
                  )}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="space-y-3">
              {isPersonalEntry && (
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={(entry as AnimeEntry | MangaEntry).status} />
                  {personalScore && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-score-gold/15 px-2.5 py-0.5 font-mono text-xs font-bold text-score-gold tabular-nums">
                      <Star className="h-3 w-3 fill-current" />
                      {personalScore}/10
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-2 text-sm">
                {entry.mediaType && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Film className="h-3.5 w-3.5" />
                    <span>
                      Type: <span className="text-foreground">{entry.mediaType}</span>
                    </span>
                  </div>
                )}

                {progress && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Hash className="h-3.5 w-3.5" />
                    <span>
                      Progress: <span className="font-mono text-foreground">{progress}</span>
                    </span>
                  </div>
                )}

                {totalCountInfo && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Hash className="h-3.5 w-3.5" />
                    <span>
                      Length: <span className="font-mono text-foreground">{totalCountInfo}</span>
                    </span>
                  </div>
                )}

                {volumeInfo && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="font-mono">{volumeInfo}</span>
                  </div>
                )}

                {statusText && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Status: <span className="text-foreground">{statusText}</span>
                    </span>
                  </div>
                )}

                {entry.malScore != null && entry.malScore > 0 && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>
                      MAL Score:{" "}
                      <span className="font-mono font-semibold text-foreground tabular-nums">
                        {entry.malScore}
                      </span>
                    </span>
                  </div>
                )}

                <a
                  href={malUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-primary hover:underline"
                >
                  View on MyAnimeList
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {entry.synopsis && (
                <div>
                  <p className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Synopsis
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {entry.synopsis}
                  </p>
                </div>
              )}

              {personalNotes && (
                <div>
                  <p className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Your Notes
                  </p>
                  <p className="text-sm text-muted-foreground">{personalNotes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
