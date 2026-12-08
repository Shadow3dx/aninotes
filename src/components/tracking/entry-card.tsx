"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Pencil,
  Trash2,
  Star,
  Heart,
  Plus,
  MoreVertical,
  FileText,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import type { AnimeEntry, MangaEntry } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "./status-badge";
import { ProgressBar } from "./progress-bar";
import { EntryEditDialog } from "./entry-edit-dialog";
import { EntryDetailDialog } from "./entry-detail-dialog";
import {
  deleteAnimeEntry,
  deleteMangaEntry,
  toggleAnimeFavorite,
  toggleMangaFavorite,
  updateAnimeEntry,
  updateMangaEntry,
} from "@/actions/tracking";
import { fadeIn, getReducedMotionVariants } from "@/lib/motion";

interface EntryCardProps {
  entry: AnimeEntry | MangaEntry;
  type: "anime" | "manga";
  viewMode?: "grid" | "shelf";
}

export function EntryCard({ entry, type, viewMode = "grid" }: EntryCardProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [editOpen, setEditOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [favoriting, setFavoriting] = useState(false);
  const [incrementing, setIncrementing] = useState(false);

  const isAnime = type === "anime";
  const animeEntry = entry as AnimeEntry;
  const mangaEntry = entry as MangaEntry;

  const current = isAnime ? animeEntry.episodesWatched : mangaEntry.chaptersRead;
  const total = isAnime ? animeEntry.totalEpisodes : mangaEntry.totalChapters;
  const unit = isAnime ? "Ep" : "Ch";
  const canIncrement = total === null || current < total;
  const variants = shouldReduceMotion ? getReducedMotionVariants(fadeIn) : fadeIn;

  async function handleIncrement(e: React.MouseEvent) {
    e.stopPropagation();
    if (!canIncrement || incrementing) return;
    setIncrementing(true);
    const nextValue = current + 1;
    const hitTotal = total !== null && nextValue >= total;
    try {
      const formData = new FormData();
      const result = isAnime
        ? await (async () => {
            formData.set("episodesWatched", String(nextValue));
            if (hitTotal) formData.set("status", "COMPLETED");
            return updateAnimeEntry(entry.id, formData);
          })()
        : await (async () => {
            formData.set("chaptersRead", String(nextValue));
            if (hitTotal) formData.set("status", "COMPLETED");
            return updateMangaEntry(entry.id, formData);
          })();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(
        hitTotal
          ? `Completed "${entry.title}" (${nextValue}/${total})!`
          : `Logged ${unit} ${nextValue} for ${entry.title}`
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setIncrementing(false);
    }
  }

  async function handleToggleFavorite() {
    setFavoriting(true);
    try {
      const result = isAnime
        ? await toggleAnimeFavorite(entry.id)
        : await toggleMangaFavorite(entry.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(entry.isFavorite ? "Removed from favorites" : "Added to favorites");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setFavoriting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const result = isAnime
        ? await deleteAnimeEntry(entry.id)
        : await deleteMangaEntry(entry.id);
      if (!result.success) {
        toast.error(result.error);
        setDeleting(false);
        return;
      }
      toast.success("Removed from list");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
      setDeleting(false);
    }
  }

  if (viewMode === "shelf") {
    const pct = total && total > 0 ? Math.min(Math.round((current / total) * 100), 100) : 0;
    return (
      <>
        <motion.div variants={variants}>
          <Card className="group relative overflow-hidden border-border/60 transition-colors hover:border-primary/50">
            <div className="relative aspect-[2/3] w-full bg-muted">
              <button
                type="button"
                onClick={() => setDetailOpen(true)}
                className="relative block h-full w-full cursor-pointer text-left"
              >
                {entry.imageUrl ? (
                  <Image
                    src={entry.imageUrl}
                    alt={entry.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 18vw"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-3 text-center text-xs text-muted-foreground">
                    {entry.title}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />
              </button>

              {/* Top pills */}
              <div className="pointer-events-none absolute left-2 right-2 top-2 flex items-start justify-between gap-1">
                {entry.mediaType ? (
                  <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
                    {entry.mediaType}
                  </span>
                ) : (
                  <span />
                )}
                {entry.score && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 backdrop-blur-sm">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    {entry.score}
                  </span>
                )}
              </div>

              {/* Bottom title & +1 stepper */}
              <div className="absolute bottom-0 left-0 right-0 space-y-1.5 p-2.5">
                <p className="line-clamp-2 text-xs font-bold leading-tight text-white">
                  {entry.title}
                </p>
                {total && total > 0 && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                )}
                <div className="flex items-center justify-between gap-1 font-mono text-[11px] text-white/90 tabular-nums">
                  <span>
                    {unit} {current}/{total ?? "?"}
                  </span>
                  <div className="flex items-center gap-1">
                    {canIncrement && (
                      <button
                        type="button"
                        onClick={handleIncrement}
                        disabled={incrementing}
                        className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground transition-transform hover:opacity-90 active:scale-95"
                      >
                        +1
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditOpen(true);
                      }}
                      aria-label={`Edit ${entry.title}`}
                      className="rounded bg-black/60 p-1 text-white/80 hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <EntryEditDialog entry={entry} type={type} open={editOpen} onOpenChange={setEditOpen} />
        <EntryDetailDialog entry={entry} type={type} open={detailOpen} onOpenChange={setDetailOpen} />
      </>
    );
  }

  return (
    <>
      <motion.div variants={variants}>
        <Card className="overflow-hidden border-border/60 transition-colors hover:border-primary/40">
          <div className="flex gap-3.5 p-3.5">
            {/* Cover image (aspect-[2/3]) */}
            <button
              type="button"
              onClick={() => setDetailOpen(true)}
              className="relative aspect-[2/3] w-20 flex-shrink-0 cursor-pointer overflow-hidden rounded-lg bg-muted"
            >
              {entry.imageUrl ? (
                <Image
                  src={entry.imageUrl}
                  alt={entry.title}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No Image
                </div>
              )}
              {entry.mediaType && (
                <span className="absolute left-1 top-1 rounded bg-black/70 px-1 py-0.5 font-mono text-[9px] font-bold text-white">
                  {entry.mediaType}
                </span>
              )}
            </button>

            {/* Info */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailOpen(true)}
                    className="line-clamp-2 cursor-pointer text-left text-sm font-bold leading-snug transition-colors hover:text-primary"
                  >
                    {entry.title}
                  </button>

                  {/* Actions menu + quick +1 */}
                  <div className="flex shrink-0 items-center gap-1">
                    {canIncrement ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleIncrement}
                        disabled={incrementing}
                        className="h-7 gap-0.5 px-2 font-mono text-[11px] font-bold"
                        title={`Increment ${unit}`}
                      >
                        <Plus className="h-3 w-3" />
                        1 {unit}
                      </Button>
                    ) : (
                      <span className="inline-flex h-7 items-center gap-1 rounded-md bg-anime-sky/15 px-2 font-mono text-[11px] font-bold text-anime-sky">
                        <Check className="h-3 w-3" />
                        Done
                      </span>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Edit ${entry.title}`}
                      title={`Edit ${entry.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`More actions for ${entry.title}`}
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => setTimeout(() => setEditOpen(true), 0)}
                        >
                          <Pencil className="mr-2 h-3.5 w-3.5" />
                          Edit entry
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handleToggleFavorite}
                          disabled={favoriting}
                        >
                          <Heart
                            className={cn(
                              "mr-2 h-3.5 w-3.5",
                              entry.isFavorite && "fill-red-500 text-red-500"
                            )}
                          />
                          {entry.isFavorite ? "Unfavorite" : "Favorite"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => setTimeout(() => setDeleteOpen(true), 0)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  <StatusBadge status={entry.status} />
                  {entry.score && (
                    <span className="inline-flex items-center gap-0.5 font-mono font-bold text-score-gold tabular-nums">
                      <Star className="h-3 w-3 fill-current" />
                      {entry.score}/10
                    </span>
                  )}
                  {entry.malScore != null && entry.malScore > 0 && (
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      MAL {entry.malScore}
                    </span>
                  )}
                  {entry.notes && (
                    <span
                      title="Has personal notes"
                      className="text-muted-foreground"
                    >
                      <FileText className="h-3 w-3" />
                    </span>
                  )}
                  {entry.isFavorite && (
                    <Heart className="h-3 w-3 fill-red-500 text-red-500" />
                  )}
                </div>
              </div>

              <ProgressBar
                current={current}
                total={total}
                unit={unit}
                status={entry.status}
              />
            </div>
          </div>
        </Card>
      </motion.div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from list?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove &quot;{entry.title}&quot; from your {type} list? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EntryEditDialog entry={entry} type={type} open={editOpen} onOpenChange={setEditOpen} />
      <EntryDetailDialog entry={entry} type={type} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}
