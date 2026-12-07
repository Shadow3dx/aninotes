"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Star, Film, BookOpen } from "lucide-react";
import type { AnimeEntry, MangaEntry } from "@prisma/client";
import { staggerContainer, fadeIn, getReducedMotionVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { EntryDetailDialog } from "./entry-detail-dialog";

interface FavoriteItem {
  entry: AnimeEntry | MangaEntry;
  mediaKind: "anime" | "manga";
}

interface ProfileFavoritesProps {
  items: FavoriteItem[];
}

function getRankBadgeClass(rank: number) {
  if (rank === 1) return "bg-amber-400 text-slate-950";
  if (rank === 2) return "bg-slate-300 text-slate-950";
  if (rank === 3) return "bg-amber-600 text-white";
  return "bg-primary text-primary-foreground";
}

export function ProfileFavorites({ items }: ProfileFavoritesProps) {
  const shouldReduceMotion = useReducedMotion();
  const [selectedEntry, setSelectedEntry] = useState<FavoriteItem | null>(null);

  if (items.length === 0) return null;

  const containerVariants = shouldReduceMotion
    ? getReducedMotionVariants(staggerContainer)
    : staggerContainer;
  const itemVariants = shouldReduceMotion ? getReducedMotionVariants(fadeIn) : fadeIn;

  return (
    <div className="mb-8">
      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
        <Heart className="h-5 w-5 fill-red-500 text-red-500" />
        Top Favorites
      </h2>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
      >
        {items.map(({ entry, mediaKind }, idx) => (
          <motion.div
            key={entry.id}
            variants={itemVariants}
            className="group relative cursor-pointer overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm transition-colors hover:border-primary/50"
            onClick={() => setSelectedEntry({ entry, mediaKind })}
          >
            <div className="relative aspect-[2/3] w-full bg-muted">
              {entry.imageUrl ? (
                <Image
                  src={entry.imageUrl}
                  alt={entry.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No Image
                </div>
              )}

              <span
                className={cn(
                  "absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-black shadow",
                  getRankBadgeClass(idx + 1)
                )}
              >
                #{idx + 1}
              </span>

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-2.5">
                <h3 className="line-clamp-2 text-xs font-semibold leading-tight text-white">
                  {entry.title}
                </h3>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="flex items-center gap-0.5 text-[10px] text-white/75">
                    {mediaKind === "anime" ? (
                      <Film className="h-2.5 w-2.5" />
                    ) : (
                      <BookOpen className="h-2.5 w-2.5" />
                    )}
                    {mediaKind === "anime" ? "Anime" : "Manga"}
                  </span>
                  {entry.score && (
                    <span className="flex items-center gap-0.5 font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {entry.score}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <EntryDetailDialog
        entry={selectedEntry?.entry ?? null}
        type={selectedEntry?.mediaKind ?? "anime"}
        open={!!selectedEntry}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
      />
    </div>
  );
}
