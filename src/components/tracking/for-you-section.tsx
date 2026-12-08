"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Tv,
  BookOpen,
  Sparkles,
  RefreshCw,
  Plus,
  Check,
  X,
  Star,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import type {
  PersonalizedRecommendations,
  Recommendation,
} from "@/lib/recommendations";
import { addAnimeEntry, addMangaEntry } from "@/actions/tracking";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EntryDetailDialog } from "./entry-detail-dialog";
import { cn } from "@/lib/utils";

const DISMISSED_STORAGE_KEY = "aninotes:dismissed-recs";

function readDismissedKeys(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DISMISSED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDismissedKeys(next: Record<string, boolean>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function subTypeBadgeStyle(subType: Recommendation["subType"]): {
  label: string;
  className: string;
} {
  switch (subType) {
    case "manhwa":
      return {
        label: "MANHWA",
        className: "border border-emerald-400/50 bg-emerald-950/85 text-emerald-200",
      };
    case "manhua":
      return {
        label: "MANHUA",
        className: "border border-amber-400/50 bg-amber-950/85 text-amber-200",
      };
    case "manga":
      return {
        label: "MANGA",
        className: "border border-manga-indigo/50 bg-black/75 text-white",
      };
    case "anime":
    default:
      return {
        label: "ANIME",
        className: "border border-anime-sky/50 bg-black/75 text-white",
      };
  }
}

function RecommendationSkeletonSection() {
  return (
    <Card className="border-border/60">
      <CardHeader className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3.5 w-64" />
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-border/50"
            >
              <Skeleton className="aspect-[2/3] w-full" />
              <div className="space-y-2 p-2.5">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-7 w-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ForYouSection() {
  const router = useRouter();
  const [data, setData] = useState<PersonalizedRecommendations | null>(null);
  const [loading, setLoading] = useState(true);
  const [shuffling, setShuffling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [animeSeedFilter, setAnimeSeedFilter] = useState<number | "all">("all");
  const [mangaSeedFilter, setMangaSeedFilter] = useState<number | "all">("all");
  const [mangaOriginFilter, setMangaOriginFilter] = useState<
    "all" | "manga" | "manhwa"
  >("all");

  const [dismissedKeys, setDismissedKeys] = useState<Record<string, boolean>>({});
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<Recommendation | null>(null);

  useEffect(() => {
    setDismissedKeys(readDismissedKeys());
  }, []);

  const loadRecommendations = useCallback(async (shuffle = false) => {
    if (shuffle) {
      setShuffling(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetch(
        shuffle ? "/api/recommendations?shuffle=1" : "/api/recommendations"
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.anime || !json?.manga) {
        throw new Error(json?.error || "Failed to load recommendations");
      }
      setData(json as PersonalizedRecommendations);
      if (shuffle) {
        setAnimeSeedFilter("all");
        setMangaSeedFilter("all");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load recommendations"
      );
    } finally {
      setLoading(false);
      setShuffling(false);
    }
  }, []);

  useEffect(() => {
    loadRecommendations(false);
  }, [loadRecommendations]);

  function handleDismiss(rec: Recommendation) {
    const key = `${rec.mediaType}-${rec.malId}`;
    const next = { ...dismissedKeys, [key]: true };
    setDismissedKeys(next);
    writeDismissedKeys(next);
  }

  function handleResetDismissed() {
    setDismissedKeys({});
    writeDismissedKeys({});
    toast.success("Restored hidden recommendations");
  }

  async function handleQuickAdd(rec: Recommendation) {
    const key = `${rec.mediaType}-${rec.malId}`;
    setAddingKey(key);

    try {
      const formData = new FormData();
      formData.set("malId", String(rec.malId));
      formData.set("title", rec.title);
      formData.set("imageUrl", rec.imageUrl ?? "");
      formData.set("synopsis", rec.entry?.synopsis ?? "");
      formData.set("mediaType", rec.entry?.mediaType ?? "");
      if (rec.entry?.malScore != null) {
        formData.set("malScore", String(rec.entry.malScore));
      }

      let result;
      if (rec.mediaType === "anime") {
        formData.set("status", "PLAN_TO_WATCH");
        if (rec.entry?.totalEpisodes != null) {
          formData.set("totalEpisodes", String(rec.entry.totalEpisodes));
        }
        formData.set("airingStatus", rec.entry?.airingStatus ?? "");
        result = await addAnimeEntry(formData);
      } else {
        formData.set("status", "PLAN_TO_READ");
        if (rec.entry?.totalChapters != null) {
          formData.set("totalChapters", String(rec.entry.totalChapters));
        }
        if (rec.entry?.totalVolumes != null) {
          formData.set("totalVolumes", String(rec.entry.totalVolumes));
        }
        formData.set("publishingStatus", rec.entry?.publishingStatus ?? "");
        result = await addMangaEntry(formData);
      }

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setAddedKeys((prev) => ({ ...prev, [key]: true }));
      toast.success(`Added "${rec.title}" to your list`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setAddingKey(null);
    }
  }

  const visibleAnime = useMemo(() => {
    if (!data) return [];
    return data.anime.items.filter((item) => {
      if (dismissedKeys[`anime-${item.malId}`]) return false;
      if (animeSeedFilter !== "all") {
        return item.seedMalIds.includes(animeSeedFilter);
      }
      return true;
    });
  }, [data, dismissedKeys, animeSeedFilter]);

  const visibleManga = useMemo(() => {
    if (!data) return [];
    return data.manga.items.filter((item) => {
      if (dismissedKeys[`manga-${item.malId}`]) return false;
      if (mangaOriginFilter === "manhwa") {
        if (item.subType !== "manhwa") return false;
      } else if (mangaOriginFilter === "manga") {
        if (item.subType === "manhwa") return false;
      }
      if (mangaSeedFilter !== "all") {
        return item.seedMalIds.includes(mangaSeedFilter);
      }
      return true;
    });
  }, [data, dismissedKeys, mangaOriginFilter, mangaSeedFilter]);

  const dismissedCount = Object.keys(dismissedKeys).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <RecommendationSkeletonSection />
        <RecommendationSkeletonSection />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-border/60 py-10 text-center">
        <CardContent className="space-y-3">
          <Sparkles className="mx-auto h-8 w-8 text-primary/60" />
          <p className="text-sm font-medium text-destructive">
            {error || "Could not load recommendations right now."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadRecommendations(false)}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/60 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Tailored from your favorites, highest-rated picks, and current list.
          </span>
        </div>
        <div className="flex items-center gap-2">
          {dismissedCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetDismissed}
              className="h-8 text-xs text-muted-foreground"
            >
              <RotateCcw className="mr-1 h-3 w-3" />
              Reset hidden ({dismissedCount})
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={shuffling}
            onClick={() => loadRecommendations(true)}
            className="h-8 text-xs"
          >
            <RefreshCw
              className={cn("mr-1.5 h-3.5 w-3.5", shuffling && "animate-spin")}
            />
            {shuffling ? "Refreshing..." : "Shuffle Picks"}
          </Button>
        </div>
      </div>

      {/* SECTION 1: Recommended Anime */}
      <Card className="border-border/60">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Tv className="h-5 w-5 text-anime-sky" />
                Recommended Anime
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {data.anime.hasListEntries
                  ? "Picked from the anime you've watched and rated"
                  : "Add and rate anime in your list for personalized picks"}
              </p>
            </div>
          </div>

          {data.anime.seeds.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
              <button
                type="button"
                onClick={() => setAnimeSeedFilter("all")}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  animeSeedFilter === "all"
                    ? "border-anime-sky bg-anime-sky/15 text-anime-sky"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground"
                )}
              >
                All
              </button>
              {data.anime.seeds.map((seed) => (
                <button
                  key={seed.malId}
                  type="button"
                  onClick={() => setAnimeSeedFilter(seed.malId)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    animeSeedFilter === seed.malId
                      ? "border-anime-sky bg-anime-sky/15 text-anime-sky"
                      : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground"
                  )}
                >
                  Because of {seed.title}
                </button>
              ))}
            </div>
          )}
        </CardHeader>

        <CardContent>
          {visibleAnime.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {visibleAnime.map((rec) => (
                <RecommendationCard
                  key={`anime-${rec.malId}`}
                  rec={rec}
                  isAdded={!!addedKeys[`anime-${rec.malId}`]}
                  isAdding={addingKey === `anime-${rec.malId}`}
                  actionLabel="Plan to Watch"
                  onSelect={() => rec.entry && setSelected(rec)}
                  onAdd={() => handleQuickAdd(rec)}
                  onDismiss={() => handleDismiss(rec)}
                />
              ))}
            </div>
          ) : (
            <EmptyRecommendationBox
              message={
                data.anime.hasListEntries
                  ? "No anime recommendations match this filter right now."
                  : "Watch and add a few anime to unlock personalized anime recommendations."
              }
              ctaLabel="Browse Anime"
            />
          )}
        </CardContent>
      </Card>

      {/* SECTION 2: Recommended Manga & Manhwa */}
      <Card className="border-border/60">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-manga-indigo" />
                Recommended Manga & Manhwa
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {data.manga.hasListEntries
                  ? "Curated from the manga & manhwa you've read and rated"
                  : "Add manga or manhwa to unlock personalized reading picks"}
              </p>
            </div>

            {/* All | Manga | Manhwa filter */}
            <div className="inline-flex rounded-lg border border-border/60 bg-muted/50 p-0.5">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "manga", label: "Manga" },
                  { value: "manhwa", label: "Manhwa" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMangaOriginFilter(opt.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    mangaOriginFilter === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {data.manga.seeds.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
              <button
                type="button"
                onClick={() => setMangaSeedFilter("all")}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  mangaSeedFilter === "all"
                    ? "border-manga-indigo bg-manga-indigo/15 text-manga-indigo"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground"
                )}
              >
                All
              </button>
              {data.manga.seeds.map((seed) => (
                <button
                  key={seed.malId}
                  type="button"
                  onClick={() => setMangaSeedFilter(seed.malId)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    mangaSeedFilter === seed.malId
                      ? "border-manga-indigo bg-manga-indigo/15 text-manga-indigo"
                      : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground"
                  )}
                >
                  Because of {seed.title}
                </button>
              ))}
            </div>
          )}
        </CardHeader>

        <CardContent>
          {visibleManga.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {visibleManga.map((rec) => (
                <RecommendationCard
                  key={`manga-${rec.malId}`}
                  rec={rec}
                  isAdded={!!addedKeys[`manga-${rec.malId}`]}
                  isAdding={addingKey === `manga-${rec.malId}`}
                  actionLabel="Plan to Read"
                  onSelect={() => rec.entry && setSelected(rec)}
                  onAdd={() => handleQuickAdd(rec)}
                  onDismiss={() => handleDismiss(rec)}
                />
              ))}
            </div>
          ) : (
            <EmptyRecommendationBox
              message={
                data.manga.hasListEntries
                  ? "No manga or manhwa recommendations match this filter right now."
                  : "Read and add a few manga or manhwa to unlock personalized recommendations."
              }
              ctaLabel="Browse Manga & Manhwa"
            />
          )}
        </CardContent>
      </Card>

      <EntryDetailDialog
        entry={selected?.entry ?? null}
        type={selected?.mediaType ?? "anime"}
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}

function RecommendationCard({
  rec,
  isAdded,
  isAdding,
  actionLabel,
  onSelect,
  onAdd,
  onDismiss,
}: {
  rec: Recommendation;
  isAdded: boolean;
  isAdding: boolean;
  actionLabel: string;
  onSelect: () => void;
  onAdd: () => void;
  onDismiss: () => void;
}) {
  const badge = subTypeBadgeStyle(rec.subType);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card transition-colors hover:border-primary/40">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted">
        <button
          type="button"
          className="relative block h-full w-full cursor-pointer text-left"
          onClick={onSelect}
        >
          {rec.imageUrl ? (
            <Image
              src={rec.imageUrl}
              alt={rec.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-3 text-center text-xs text-muted-foreground">
              {rec.title}
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
        </button>

        <span
          className={cn(
            "pointer-events-none absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase backdrop-blur-sm",
            badge.className
          )}
        >
          {badge.label}
        </span>

        <button
          type="button"
          aria-label={`Hide ${rec.title}`}
          title="Not interested"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="absolute right-2 top-2 rounded-full bg-black/65 p-1 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/90 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>

        {rec.entry?.malScore != null && rec.entry.malScore > 0 && (
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-0.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 backdrop-blur-sm">
            <Star className="h-2.5 w-2.5 fill-current" />
            {rec.entry.malScore}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
        <div>
          <button
            type="button"
            onClick={onSelect}
            className="line-clamp-2 text-left text-xs font-semibold leading-snug hover:text-primary"
          >
            {rec.title}
          </button>
          <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
            {rec.reason}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isAdded ? "secondary" : "outline"}
          disabled={isAdded || isAdding}
          onClick={onAdd}
          className="h-7 w-full text-xs"
        >
          {isAdded ? (
            <>
              <Check className="mr-1 h-3 w-3 text-emerald-500" />
              Added
            </>
          ) : (
            <>
              <Plus className="mr-1 h-3 w-3" />
              {isAdding ? "Adding..." : actionLabel}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function EmptyRecommendationBox({
  message,
  ctaLabel,
}: {
  message: string;
  ctaLabel: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border/60 py-10 text-center">
      <p className="px-4 text-sm text-muted-foreground">{message}</p>
      <Link href="/my-list/search">
        <Button variant="outline" size="sm" className="mt-3">
          {ctaLabel}
        </Button>
      </Link>
    </div>
  );
}
