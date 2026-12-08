import { prisma } from "@/lib/prisma";
import type { PublicMediaEntry } from "@/types";

const ANILIST_GRAPHQL = "https://graphql.anilist.co";

export interface RecommendationSeed {
  malId: number;
  title: string;
}

export interface Recommendation {
  malId: number;
  title: string;
  imageUrl: string | null;
  mediaType: "anime" | "manga";
  subType: "anime" | "manga" | "manhwa" | "manhua";
  countryOfOrigin: string | null;
  reason: string;
  seedMalIds: number[];
  entry: PublicMediaEntry | null;
}

export interface RecommendationBucket {
  items: Recommendation[];
  seeds: RecommendationSeed[];
  hasListEntries: boolean;
}

export interface PersonalizedRecommendations {
  anime: RecommendationBucket;
  manga: RecommendationBucket;
}

interface UserSeedCandidate {
  malId: number;
  title: string;
  score: number | null;
  status: string;
  isFavorite: boolean;
  updatedAt: Date;
}

interface AniListRecMedia {
  id: number;
  idMal: number | null;
  type: "ANIME" | "MANGA";
  format: string | null;
  countryOfOrigin: string | null;
  status: string | null;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  averageScore: number | null;
  title: { english: string | null; romaji: string | null } | null;
  coverImage: { large: string | null; medium: string | null } | null;
  description: string | null;
  isAdult?: boolean;
}

interface AniListSeedNode {
  id: number;
  idMal: number | null;
  genres?: string[];
  countryOfOrigin: string | null;
  title: { english: string | null; romaji: string | null } | null;
  recommendations?: {
    nodes?: Array<{
      rating: number | null;
      mediaRecommendation: AniListRecMedia | null;
    }>;
  };
}

function stripHtml(html: string | null): string | null {
  if (!html) return null;
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickSeeds(
  entries: UserSeedCandidate[],
  shuffle: boolean
): UserSeedCandidate[] {
  const eligible = entries.filter((e) => e.status !== "DROPPED");
  const sorted = [...eligible].sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
    const scoreA = a.score ?? 0;
    const scoreB = b.score ?? 0;
    if (scoreA !== scoreB) return scoreB - scoreA;
    const activeA =
      a.status === "COMPLETED" || a.status === "WATCHING" || a.status === "READING";
    const activeB =
      b.status === "COMPLETED" || b.status === "WATCHING" || b.status === "READING";
    if (activeA !== activeB) return activeA ? -1 : 1;
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });

  const pool = sorted.slice(0, 15);
  if (!shuffle || pool.length <= 6) {
    return pool.slice(0, 6);
  }
  return shuffleArray(pool).slice(0, 6);
}

function resolveSubType(
  mediaType: "anime" | "manga",
  countryOfOrigin: string | null
): "anime" | "manga" | "manhwa" | "manhua" {
  if (mediaType === "anime") return "anime";
  if (countryOfOrigin === "KR") return "manhwa";
  if (countryOfOrigin === "CN") return "manhua";
  return "manga";
}

function resolveDisplayMediaType(
  mediaType: "anime" | "manga",
  countryOfOrigin: string | null,
  format: string | null
): string | null {
  if (mediaType === "manga") {
    if (countryOfOrigin === "KR") return "Manhwa";
    if (countryOfOrigin === "CN") return "Manhua";
  }
  return format ?? null;
}

function toPublicEntry(
  mediaType: "anime" | "manga",
  rec: AniListRecMedia,
  malId: number
): PublicMediaEntry {
  const title = rec.title?.english || rec.title?.romaji || "Untitled";
  const imageUrl = rec.coverImage?.large || rec.coverImage?.medium || null;
  const malScore =
    rec.averageScore != null ? Number((rec.averageScore / 10).toFixed(1)) : null;

  return {
    malId,
    title,
    imageUrl,
    synopsis: stripHtml(rec.description),
    mediaType: resolveDisplayMediaType(
      mediaType,
      rec.countryOfOrigin,
      rec.format
    ),
    malScore,
    ...(mediaType === "anime"
      ? {
          totalEpisodes: rec.episodes ?? null,
          airingStatus: rec.status ?? null,
        }
      : {
          totalChapters: rec.chapters ?? null,
          totalVolumes: rec.volumes ?? null,
          publishingStatus: rec.status ?? null,
        }),
  };
}

async function fetchAniListSeedRecommendations(
  seeds: UserSeedCandidate[],
  type: "ANIME" | "MANGA"
): Promise<{ media: AniListSeedNode[]; genres: string[] }> {
  if (seeds.length === 0) return { media: [], genres: [] };

  const query = `
    query ($malIds: [Int], $type: MediaType) {
      Page(perPage: 6) {
        media(idMal_in: $malIds, type: $type) {
          id
          idMal
          genres
          countryOfOrigin
          title { english romaji }
          recommendations(sort: RATING_DESC, perPage: 8) {
            nodes {
              rating
              mediaRecommendation {
                id
                idMal
                type
                format
                countryOfOrigin
                status
                episodes
                chapters
                volumes
                averageScore
                isAdult
                title { english romaji }
                coverImage { large medium }
                description(asHtml: false)
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch(ANILIST_GRAPHQL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          malIds: seeds.map((s) => s.malId),
          type,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return { media: [], genres: [] };
    const json = (await res.json()) as {
      data?: { Page?: { media?: AniListSeedNode[] } };
    };
    const media = Array.isArray(json.data?.Page?.media)
      ? json.data.Page.media
      : [];

    const genreCounts = new Map<string, number>();
    for (const m of media) {
      for (const g of m.genres ?? []) {
        genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
      }
    }
    const genres = [...genreCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g);

    return { media, genres };
  } catch {
    return { media: [], genres: [] };
  }
}

async function fetchManhwaEnrichment(
  genres: string[],
  excludeIds: Set<number>,
  limit = 6
): Promise<Recommendation[]> {
  const query = `
    query ($genres: [String], $perPage: Int) {
      Page(perPage: $perPage) {
        media(
          type: MANGA
          countryOfOrigin: "KR"
          genre_in: $genres
          isAdult: false
          sort: SCORE_DESC
        ) {
          id
          idMal
          type
          format
          countryOfOrigin
          status
          episodes
          chapters
          volumes
          averageScore
          isAdult
          title { english romaji }
          coverImage { large medium }
          description(asHtml: false)
        }
      }
    }
  `;

  const fallbackQuery = `
    query ($perPage: Int) {
      Page(perPage: $perPage) {
        media(
          type: MANGA
          countryOfOrigin: "KR"
          isAdult: false
          sort: SCORE_DESC
        ) {
          id
          idMal
          type
          format
          countryOfOrigin
          status
          episodes
          chapters
          volumes
          averageScore
          isAdult
          title { english romaji }
          coverImage { large medium }
          description(asHtml: false)
        }
      }
    }
  `;

  const useGenres = genres.slice(0, 3);
  try {
    const res = await fetch(ANILIST_GRAPHQL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: useGenres.length > 0 ? query : fallbackQuery,
        variables:
          useGenres.length > 0
            ? { genres: useGenres, perPage: 12 }
            : { perPage: 12 },
      }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: { Page?: { media?: AniListRecMedia[] } };
    };
    const items = Array.isArray(json.data?.Page?.media)
      ? json.data.Page.media
      : [];

    const results: Recommendation[] = [];
    for (const rec of items) {
      if (results.length >= limit) break;
      if (rec.isAdult) continue;
      const malId = rec.idMal ?? rec.id;
      if (!Number.isInteger(malId) || malId <= 0 || excludeIds.has(malId)) {
        continue;
      }
      const title = rec.title?.english || rec.title?.romaji;
      if (!title) continue;

      excludeIds.add(malId);
      results.push({
        malId,
        title,
        imageUrl: rec.coverImage?.large || rec.coverImage?.medium || null,
        mediaType: "manga",
        subType: "manhwa",
        countryOfOrigin: rec.countryOfOrigin ?? "KR",
        reason:
          useGenres.length > 0
            ? `Top Manhwa matching your taste (${useGenres.slice(0, 2).join(", ")})`
            : "Top-rated Manhwa pick",
        seedMalIds: [],
        entry: toPublicEntry("manga", rec, malId),
      });
    }
    return results;
  } catch {
    return [];
  }
}

function buildReason(
  mediaType: "anime" | "manga",
  matchedSeeds: UserSeedCandidate[]
): string {
  const topSeed = matchedSeeds[0];
  if (!topSeed) {
    return mediaType === "anime"
      ? "Recommended based on your anime list"
      : "Recommended based on your manga & manhwa list";
  }

  if (matchedSeeds.length >= 2) {
    const noun = mediaType === "anime" ? "anime" : "titles";
    return `Matches ${matchedSeeds.length} ${noun} in your list (incl. ${topSeed.title})`;
  }

  if (topSeed.isFavorite) {
    return `Because you favorited ${topSeed.title}`;
  }

  if (topSeed.score != null && topSeed.score >= 7) {
    return `Because you rated ${topSeed.title} ${topSeed.score}/10`;
  }

  return `Because you ${mediaType === "anime" ? "watched" : "read"} ${topSeed.title}`;
}

function aggregateSeedRecommendations(
  mediaType: "anime" | "manga",
  seeds: UserSeedCandidate[],
  seedNodes: AniListSeedNode[],
  excludeIds: Set<number>,
  limit: number
): { items: Recommendation[]; activeSeeds: RecommendationSeed[] } {
  const seedByMalId = new Map<number, UserSeedCandidate>(
    seeds.map((s) => [s.malId, s])
  );

  const candidates = new Map<
    number,
    {
      rec: AniListRecMedia;
      score: number;
      matchedSeeds: UserSeedCandidate[];
    }
  >();

  for (const node of seedNodes) {
    const seedMalId = node.idMal ?? node.id;
    const seedEntry = seedByMalId.get(seedMalId);
    if (!seedEntry) continue;

    for (const rel of node.recommendations?.nodes ?? []) {
      const rec = rel.mediaRecommendation;
      if (!rec || rec.isAdult) continue;
      const expectedType = mediaType === "anime" ? "ANIME" : "MANGA";
      if (rec.type !== expectedType) continue;

      const malId = rec.idMal ?? rec.id;
      if (!Number.isInteger(malId) || malId <= 0 || excludeIds.has(malId)) {
        continue;
      }

      const title = rec.title?.english || rec.title?.romaji;
      if (!title) continue;

      const weight = Math.max(rel.rating ?? 1, 1);
      const existing = candidates.get(malId);
      if (existing) {
        if (!existing.matchedSeeds.some((s) => s.malId === seedEntry.malId)) {
          existing.matchedSeeds.push(seedEntry);
        }
        existing.score += weight;
      } else {
        candidates.set(malId, {
          rec,
          score: weight,
          matchedSeeds: [seedEntry],
        });
      }
    }
  }

  const ranked = [...candidates.entries()]
    .map(([malId, c]) => ({
      malId,
      ...c,
      totalRank: c.score + c.matchedSeeds.length * 1000,
    }))
    .sort((a, b) => b.totalRank - a.totalRank)
    .slice(0, limit);

  const activeSeedIds = new Set<number>();
  const items: Recommendation[] = ranked.map(({ malId, rec, matchedSeeds }) => {
    for (const s of matchedSeeds) {
      activeSeedIds.add(s.malId);
    }
    const title = rec.title?.english || rec.title?.romaji || "Untitled";
    return {
      malId,
      title,
      imageUrl: rec.coverImage?.large || rec.coverImage?.medium || null,
      mediaType,
      subType: resolveSubType(mediaType, rec.countryOfOrigin),
      countryOfOrigin: rec.countryOfOrigin ?? null,
      reason: buildReason(mediaType, matchedSeeds),
      seedMalIds: matchedSeeds.map((s) => s.malId),
      entry: toPublicEntry(mediaType, rec, malId),
    };
  });

  const activeSeeds = seeds
    .filter((s) => activeSeedIds.has(s.malId))
    .map((s) => ({ malId: s.malId, title: s.title }));

  return { items, activeSeeds };
}

async function fetchDbFallbackForMedium(
  userId: string,
  mediaType: "anime" | "manga",
  excludeIds: Set<number>,
  limit = 6
): Promise<Recommendation[]> {
  if (mediaType === "anime") {
    const entries = await prisma.animeEntry.findMany({
      where: {
        userId: { not: userId },
        malScore: { gte: 7.5 },
        malId: { notIn: [...excludeIds] },
      },
      select: {
        malId: true,
        title: true,
        imageUrl: true,
        synopsis: true,
        totalEpisodes: true,
        mediaType: true,
        airingStatus: true,
        malScore: true,
      },
      orderBy: { malScore: "desc" },
      distinct: ["malId"],
      take: limit,
    });

    return entries.map((e) => ({
      malId: e.malId,
      title: e.title,
      imageUrl: e.imageUrl,
      mediaType: "anime",
      subType: "anime",
      countryOfOrigin: "JP",
      reason: `MAL score ${e.malScore != null ? e.malScore.toFixed(1) : "?"} · tracked on AniNotes`,
      seedMalIds: [],
      entry: e,
    }));
  }

  const entries = await prisma.mangaEntry.findMany({
    where: {
      userId: { not: userId },
      malScore: { gte: 7.5 },
      malId: { notIn: [...excludeIds] },
    },
    select: {
      malId: true,
      title: true,
      imageUrl: true,
      synopsis: true,
      totalChapters: true,
      totalVolumes: true,
      mediaType: true,
      publishingStatus: true,
      malScore: true,
    },
    orderBy: { malScore: "desc" },
    distinct: ["malId"],
    take: limit,
  });

  return entries.map((e) => {
    const lowerType = e.mediaType?.toLowerCase();
    const subType =
      lowerType === "manhwa"
        ? "manhwa"
        : lowerType === "manhua"
          ? "manhua"
          : "manga";
    return {
      malId: e.malId,
      title: e.title,
      imageUrl: e.imageUrl,
      mediaType: "manga",
      subType,
      countryOfOrigin: subType === "manhwa" ? "KR" : subType === "manhua" ? "CN" : "JP",
      reason: `MAL score ${e.malScore != null ? e.malScore.toFixed(1) : "?"} · tracked on AniNotes`,
      seedMalIds: [],
      entry: e,
    };
  });
}

export async function getPersonalizedRecommendations(
  userId: string,
  options?: { shuffle?: boolean }
): Promise<PersonalizedRecommendations> {
  const shuffle = options?.shuffle ?? false;

  const [userAnime, userManga] = await Promise.all([
    prisma.animeEntry.findMany({
      where: { userId },
      select: {
        malId: true,
        title: true,
        score: true,
        status: true,
        isFavorite: true,
        updatedAt: true,
      },
    }),
    prisma.mangaEntry.findMany({
      where: { userId },
      select: {
        malId: true,
        title: true,
        score: true,
        status: true,
        isFavorite: true,
        updatedAt: true,
      },
    }),
  ]);

  const userAnimeIds = new Set(userAnime.map((e) => e.malId));
  const userMangaIds = new Set(userManga.map((e) => e.malId));

  const animeSeeds = pickSeeds(userAnime, shuffle);
  const mangaSeeds = pickSeeds(userManga, shuffle);

  const [animeSeedData, mangaSeedData] = await Promise.all([
    fetchAniListSeedRecommendations(animeSeeds, "ANIME"),
    fetchAniListSeedRecommendations(mangaSeeds, "MANGA"),
  ]);

  const animeAgg = aggregateSeedRecommendations(
    "anime",
    animeSeeds,
    animeSeedData.media,
    new Set(userAnimeIds),
    12
  );

  const mangaAgg = aggregateSeedRecommendations(
    "manga",
    mangaSeeds,
    mangaSeedData.media,
    new Set(userMangaIds),
    12
  );

  // Enrich with genre-matched Manhwa if fewer than 4 manhwa picks came from seeds
  const mangaExclude = new Set([
    ...userMangaIds,
    ...mangaAgg.items.map((item) => item.malId),
  ]);
  const existingManhwaCount = mangaAgg.items.filter(
    (item) => item.subType === "manhwa"
  ).length;

  let finalMangaItems = [...mangaAgg.items];
  if (
    existingManhwaCount < 4 &&
    (userManga.length > 0 || userAnime.length > 0)
  ) {
    const enrichmentGenres =
      mangaSeedData.genres.length > 0
        ? mangaSeedData.genres
        : animeSeedData.genres;
    const manhwaExtra = await fetchManhwaEnrichment(
      enrichmentGenres,
      mangaExclude,
      6
    );
    finalMangaItems = [...finalMangaItems, ...manhwaExtra];
  }

  // Fallback to platform DB picks if AniList returned nothing for a populated or cold account
  let finalAnimeItems = animeAgg.items;
  if (finalAnimeItems.length === 0) {
    finalAnimeItems = await fetchDbFallbackForMedium(
      userId,
      "anime",
      new Set(userAnimeIds),
      8
    );
  }
  if (finalMangaItems.length === 0) {
    finalMangaItems = await fetchDbFallbackForMedium(
      userId,
      "manga",
      new Set(userMangaIds),
      8
    );
  }

  return {
    anime: {
      items: finalAnimeItems,
      seeds: animeAgg.activeSeeds,
      hasListEntries: userAnime.length > 0,
    },
    manga: {
      items: finalMangaItems,
      seeds: mangaAgg.activeSeeds,
      hasListEntries: userManga.length > 0,
    },
  };
}

export async function getRecommendations(
  userId: string
): Promise<Recommendation[]> {
  const personalized = await getPersonalizedRecommendations(userId);
  return [...personalized.anime.items.slice(0, 4), ...personalized.manga.items.slice(0, 4)];
}
