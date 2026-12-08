"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Search, LayoutGrid, BookImage, Sparkles } from "lucide-react";
import type { AnimeEntry, MangaEntry } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrackingStatsBar } from "./tracking-stats-bar";
import { EntryCard } from "./entry-card";
import { ForYouSection } from "./for-you-section";
import { staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { TrackingStats } from "@/types";

interface TrackingDashboardProps {
  animeEntries: AnimeEntry[];
  mangaEntries: MangaEntry[];
  animeStats: TrackingStats;
  mangaStats: TrackingStats;
}

type TrackableEntry = {
  status: string;
  title: string;
  score: number | null;
  malScore: number | null;
  updatedAt: Date;
};

function getProgressPct(entry: AnimeEntry | MangaEntry): number {
  if ("episodesWatched" in entry) {
    return entry.totalEpisodes && entry.totalEpisodes > 0
      ? entry.episodesWatched / entry.totalEpisodes
      : entry.episodesWatched > 0
        ? 0.01
        : 0;
  }
  return entry.totalChapters && entry.totalChapters > 0
    ? entry.chaptersRead / entry.totalChapters
    : entry.chaptersRead > 0
      ? 0.01
      : 0;
}

function computeFilteredEntries<T extends TrackableEntry>(
  entries: T[],
  statusFilter: string,
  sort: string,
  search: string
) {
  let filtered = entries;
  if (statusFilter !== "all") {
    filtered = filtered.filter((e) => e.status === statusFilter);
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter((e) => e.title.toLowerCase().includes(q));
  }

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case "title":
        return a.title.localeCompare(b.title);
      case "score":
        return (b.score ?? 0) - (a.score ?? 0);
      case "malScore":
        return (b.malScore ?? 0) - (a.malScore ?? 0);
      case "progress":
        return (
          getProgressPct(b as unknown as AnimeEntry | MangaEntry) -
          getProgressPct(a as unknown as AnimeEntry | MangaEntry)
        );
      case "updated":
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });
}

export function TrackingDashboard({
  animeEntries,
  mangaEntries,
  animeStats,
  mangaStats,
}: TrackingDashboardProps) {
  const [animeStatusFilter, setAnimeStatusFilter] = useState("all");
  const [mangaStatusFilter, setMangaStatusFilter] = useState("all");
  const [animeSort, setAnimeSort] = useState("updated");
  const [mangaSort, setMangaSort] = useState("updated");
  const [animeSearch, setAnimeSearch] = useState("");
  const [mangaSearch, setMangaSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "shelf">("grid");

  const filteredAnime = useMemo(
    () => computeFilteredEntries(animeEntries, animeStatusFilter, animeSort, animeSearch),
    [animeEntries, animeStatusFilter, animeSort, animeSearch]
  );

  const filteredManga = useMemo(
    () => computeFilteredEntries(mangaEntries, mangaStatusFilter, mangaSort, mangaSearch),
    [mangaEntries, mangaStatusFilter, mangaSort, mangaSearch]
  );

  const animeStatuses = [
    { value: "all", label: "All", count: animeEntries.length },
    { value: "WATCHING", label: "Watching", count: animeStats.watching },
    { value: "COMPLETED", label: "Completed", count: animeStats.completed },
    { value: "ON_HOLD", label: "On Hold", count: animeStats.onHold },
    { value: "DROPPED", label: "Dropped", count: animeStats.dropped },
    { value: "PLAN_TO_WATCH", label: "Plan", count: animeStats.planTo },
  ];

  const mangaStatuses = [
    { value: "all", label: "All", count: mangaEntries.length },
    { value: "READING", label: "Reading", count: mangaStats.watching },
    { value: "COMPLETED", label: "Completed", count: mangaStats.completed },
    { value: "ON_HOLD", label: "On Hold", count: mangaStats.onHold },
    { value: "DROPPED", label: "Dropped", count: mangaStats.dropped },
    { value: "PLAN_TO_READ", label: "Plan", count: mangaStats.planTo },
  ];

  const sortOptions = [
    { value: "updated", label: "Last Updated" },
    { value: "title", label: "Title A-Z" },
    { value: "score", label: "Your Score" },
    { value: "malScore", label: "MAL Score" },
    { value: "progress", label: "Progress %" },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-anime-sky">
            My List • Workbench
          </p>
          <h1 className="font-display text-2xl font-extrabold">My List</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border/60 bg-muted/50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("shelf")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "shelf"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BookImage className="h-3.5 w-3.5" />
              Shelf
            </button>
          </div>
          <Link href="/my-list/search">
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Entry
            </Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue="anime">
        <TabsList className="mb-6">
          <TabsTrigger value="anime">Anime ({animeEntries.length})</TabsTrigger>
          <TabsTrigger value="manga">Manga ({mangaEntries.length})</TabsTrigger>
          <TabsTrigger value="for-you" className="gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            For You
          </TabsTrigger>
        </TabsList>

        <TabsContent value="anime" className="space-y-5">
          <TrackingStatsBar stats={animeStats} type="anime" />

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
            {animeStatuses.map((s) => {
              const active = animeStatusFilter === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setAnimeStatusFilter(s.value)}
                  className={cn(
                    "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/60 bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s.label}{" "}
                  <span className="ml-1 font-mono opacity-75 tabular-nums">
                    ({s.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={animeSearch}
                onChange={(e) => setAnimeSearch(e.target.value)}
                placeholder="Search your anime list..."
                className="pl-9"
              />
            </div>

            <Select value={animeSort} onValueChange={setAnimeSort}>
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredAnime.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className={cn(
                "grid gap-4",
                viewMode === "shelf"
                  ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
                  : "sm:grid-cols-2 lg:grid-cols-3"
              )}
            >
              {filteredAnime.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  type="anime"
                  viewMode={viewMode}
                />
              ))}
            </motion.div>
          ) : (
            <div className="manga-panel rounded-xl border-dashed py-14 text-center">
              <Search className="mx-auto mb-3 h-9 w-9 text-muted-foreground/40" />
              <p className="text-muted-foreground">
                {animeEntries.length === 0
                  ? "Your anime list is empty. Search and add some!"
                  : animeSearch.trim()
                    ? `No anime matching "${animeSearch}".`
                    : "No anime match this filter."}
              </p>
              {animeEntries.length === 0 && (
                <Link href="/my-list/search">
                  <Button variant="outline" className="mt-4">
                    Search Anime
                  </Button>
                </Link>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="manga" className="space-y-5">
          <TrackingStatsBar stats={mangaStats} type="manga" />

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
            {mangaStatuses.map((s) => {
              const active = mangaStatusFilter === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setMangaStatusFilter(s.value)}
                  className={cn(
                    "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/60 bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s.label}{" "}
                  <span className="ml-1 font-mono opacity-75 tabular-nums">
                    ({s.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={mangaSearch}
                onChange={(e) => setMangaSearch(e.target.value)}
                placeholder="Search your manga list..."
                className="pl-9"
              />
            </div>

            <Select value={mangaSort} onValueChange={setMangaSort}>
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredManga.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className={cn(
                "grid gap-4",
                viewMode === "shelf"
                  ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
                  : "sm:grid-cols-2 lg:grid-cols-3"
              )}
            >
              {filteredManga.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  type="manga"
                  viewMode={viewMode}
                />
              ))}
            </motion.div>
          ) : (
            <div className="manga-panel rounded-xl border-dashed py-14 text-center">
              <Search className="mx-auto mb-3 h-9 w-9 text-muted-foreground/40" />
              <p className="text-muted-foreground">
                {mangaEntries.length === 0
                  ? "Your manga list is empty. Search and add some!"
                  : mangaSearch.trim()
                    ? `No manga matching "${mangaSearch}".`
                    : "No manga match this filter."}
              </p>
              {mangaEntries.length === 0 && (
                <Link href="/my-list/search">
                  <Button variant="outline" className="mt-4">
                    Search Manga
                  </Button>
                </Link>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="for-you">
          <ForYouSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
