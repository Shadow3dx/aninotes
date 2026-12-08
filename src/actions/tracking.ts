"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  animeEntrySchema,
  mangaEntrySchema,
  updateAnimeEntrySchema,
  updateMangaEntrySchema,
} from "@/lib/validations/tracking";

export type TrackingActionResult =
  | { success: true; isFavorite?: boolean }
  | { success: false; error: string };

async function getSessionUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

function revalidateTrackingViews() {
  revalidatePath("/my-list");
  revalidatePath("/profile", "layout");
}

// --- Anime Entry Actions ---

export async function addAnimeEntry(
  formData: FormData
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = animeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid anime entry input",
    };
  }
  const data = parsed.data;

  try {
    const existing = await prisma.animeEntry.findUnique({
      where: { userId_malId: { userId, malId: data.malId } },
    });
    if (existing) {
      return { success: false, error: "This anime is already in your list" };
    }

    await prisma.animeEntry.create({
      data: {
        userId,
        malId: data.malId,
        title: data.title,
        imageUrl: data.imageUrl || null,
        synopsis: data.synopsis || null,
        totalEpisodes: data.totalEpisodes ?? null,
        mediaType: data.mediaType || null,
        airingStatus: data.airingStatus || null,
        malScore: data.malScore ?? null,
        status: data.status,
        score: data.score ?? null,
        episodesWatched: data.episodesWatched,
        notes: data.notes || null,
      },
    });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to add anime entry:", err);
    return { success: false, error: "Failed to add anime entry" };
  }
}

export async function updateAnimeEntry(
  id: string,
  formData: FormData
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = updateAnimeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid anime update input",
    };
  }
  const data = parsed.data;

  try {
    const entry = await prisma.animeEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    if (
      data.episodesWatched !== undefined &&
      data.episodesWatched !== entry.episodesWatched
    ) {
      await prisma.entryHistory.create({
        data: {
          userId,
          entryType: "ANIME",
          entryTitle: entry.title,
          field: "episodesWatched",
          oldValue: entry.episodesWatched,
          newValue: data.episodesWatched,
        },
      });
    }

    await prisma.animeEntry.update({
      where: { id },
      data: {
        ...(data.status !== undefined && { status: data.status }),
        ...(data.score !== undefined && { score: data.score ?? null }),
        ...(data.episodesWatched !== undefined && {
          episodesWatched: data.episodesWatched,
        }),
        ...(data.notes !== undefined && { notes: data.notes || null }),
      },
    });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to update anime entry:", err);
    return { success: false, error: "Failed to update anime entry" };
  }
}

export async function deleteAnimeEntry(
  id: string
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  try {
    const entry = await prisma.animeEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    await prisma.animeEntry.delete({ where: { id } });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to delete anime entry:", err);
    return { success: false, error: "Failed to delete anime entry" };
  }
}

// --- Manga Entry Actions ---

export async function addMangaEntry(
  formData: FormData
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = mangaEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid manga entry input",
    };
  }
  const data = parsed.data;

  try {
    const existing = await prisma.mangaEntry.findUnique({
      where: { userId_malId: { userId, malId: data.malId } },
    });
    if (existing) {
      return { success: false, error: "This manga is already in your list" };
    }

    await prisma.mangaEntry.create({
      data: {
        userId,
        malId: data.malId,
        title: data.title,
        imageUrl: data.imageUrl || null,
        synopsis: data.synopsis || null,
        totalChapters: data.totalChapters ?? null,
        totalVolumes: data.totalVolumes ?? null,
        mediaType: data.mediaType || null,
        publishingStatus: data.publishingStatus || null,
        malScore: data.malScore ?? null,
        status: data.status,
        score: data.score ?? null,
        chaptersRead: data.chaptersRead,
        volumesRead: data.volumesRead,
        notes: data.notes || null,
      },
    });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to add manga entry:", err);
    return { success: false, error: "Failed to add manga entry" };
  }
}

export async function updateMangaEntry(
  id: string,
  formData: FormData
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = updateMangaEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid manga update input",
    };
  }
  const data = parsed.data;

  try {
    const entry = await prisma.mangaEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    const historyPromises: Promise<unknown>[] = [];
    if (
      data.chaptersRead !== undefined &&
      data.chaptersRead !== entry.chaptersRead
    ) {
      historyPromises.push(
        prisma.entryHistory.create({
          data: {
            userId,
            entryType: "MANGA",
            entryTitle: entry.title,
            field: "chaptersRead",
            oldValue: entry.chaptersRead,
            newValue: data.chaptersRead,
          },
        })
      );
    }
    if (
      data.volumesRead !== undefined &&
      data.volumesRead !== entry.volumesRead
    ) {
      historyPromises.push(
        prisma.entryHistory.create({
          data: {
            userId,
            entryType: "MANGA",
            entryTitle: entry.title,
            field: "volumesRead",
            oldValue: entry.volumesRead,
            newValue: data.volumesRead,
          },
        })
      );
    }
    if (historyPromises.length > 0) {
      await Promise.all(historyPromises);
    }

    await prisma.mangaEntry.update({
      where: { id },
      data: {
        ...(data.status !== undefined && { status: data.status }),
        ...(data.score !== undefined && { score: data.score ?? null }),
        ...(data.chaptersRead !== undefined && {
          chaptersRead: data.chaptersRead,
        }),
        ...(data.volumesRead !== undefined && {
          volumesRead: data.volumesRead,
        }),
        ...(data.notes !== undefined && { notes: data.notes || null }),
      },
    });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to update manga entry:", err);
    return { success: false, error: "Failed to update manga entry" };
  }
}

export async function deleteMangaEntry(
  id: string
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  try {
    const entry = await prisma.mangaEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    await prisma.mangaEntry.delete({ where: { id } });

    revalidateTrackingViews();
    return { success: true };
  } catch (err) {
    console.error("Failed to delete manga entry:", err);
    return { success: false, error: "Failed to delete manga entry" };
  }
}

// --- Favorite Toggle Actions ---

export async function toggleAnimeFavorite(
  id: string
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  try {
    const entry = await prisma.animeEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    if (!entry.isFavorite) {
      const [animeCount, mangaCount] = await Promise.all([
        prisma.animeEntry.count({ where: { userId, isFavorite: true } }),
        prisma.mangaEntry.count({ where: { userId, isFavorite: true } }),
      ]);
      if (animeCount + mangaCount >= 6) {
        return { success: false, error: "Maximum 6 favorites allowed" };
      }
    }

    await prisma.animeEntry.update({
      where: { id },
      data: { isFavorite: !entry.isFavorite },
    });

    revalidateTrackingViews();
    return { success: true, isFavorite: !entry.isFavorite };
  } catch (err) {
    console.error("Failed to toggle anime favorite:", err);
    return { success: false, error: "Failed to update favorite" };
  }
}

export async function toggleMangaFavorite(
  id: string
): Promise<TrackingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to manage your list" };
  }

  try {
    const entry = await prisma.mangaEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      return { success: false, error: "Entry not found" };
    }

    if (!entry.isFavorite) {
      const [animeCount, mangaCount] = await Promise.all([
        prisma.animeEntry.count({ where: { userId, isFavorite: true } }),
        prisma.mangaEntry.count({ where: { userId, isFavorite: true } }),
      ]);
      if (animeCount + mangaCount >= 6) {
        return { success: false, error: "Maximum 6 favorites allowed" };
      }
    }

    await prisma.mangaEntry.update({
      where: { id },
      data: { isFavorite: !entry.isFavorite },
    });

    revalidateTrackingViews();
    return { success: true, isFavorite: !entry.isFavorite };
  } catch (err) {
    console.error("Failed to toggle manga favorite:", err);
    return { success: false, error: "Failed to update favorite" };
  }
}
