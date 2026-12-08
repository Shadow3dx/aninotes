"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Film, BookOpen, Sparkles, Plus, Check } from "lucide-react";
import { toast } from "sonner";
import type { PublicMediaEntry } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { addAnimeEntry, addMangaEntry } from "@/actions/tracking";
import { EntryDetailDialog } from "./entry-detail-dialog";

interface RecommendationItem {
  title: string;
  imageUrl: string | null;
  mediaType: "anime" | "manga";
  reason: string;
  malId: number;
  entry: PublicMediaEntry | null;
}

interface RecommendationsSectionProps {
  recommendations: RecommendationItem[];
}

export function RecommendationsSection({
  recommendations,
}: RecommendationsSectionProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<RecommendationItem | null>(null);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});

  if (recommendations.length === 0) return null;

  async function handleQuickAdd(rec: RecommendationItem) {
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

  return (
    <Card className="mt-6 border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="h-5 w-5 text-primary" />
          Recommended for You
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
          {recommendations.map((rec) => {
            const key = `${rec.mediaType}-${rec.malId}`;
            const isAdded = !!addedKeys[key];
            const isAdding = addingKey === key;

            return (
              <div
                key={key}
                className="group flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card transition-colors hover:border-primary/40"
              >
                <button
                  type="button"
                  className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-muted text-left"
                  onClick={() => rec.entry && setSelected(rec)}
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
                    <div className="flex h-full items-center justify-center">
                      {rec.mediaType === "anime" ? (
                        <Film className="h-8 w-8 text-muted-foreground" />
                      ) : (
                        <BookOpen className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                  )}
                  <span className="absolute left-2 top-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white backdrop-blur-sm">
                    {rec.mediaType}
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                  <div>
                    <p className="line-clamp-2 text-xs font-semibold leading-snug">
                      {rec.title}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {rec.reason}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={isAdded ? "secondary" : "outline"}
                    disabled={isAdded || isAdding}
                    onClick={() => handleQuickAdd(rec)}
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
                        {isAdding ? "Adding..." : "Add to List"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>

      <EntryDetailDialog
        entry={selected?.entry ?? null}
        type={selected?.mediaType ?? "anime"}
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </Card>
  );
}
