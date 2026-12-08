const JIKAN_BASE = "https://api.jikan.moe/v4";
const ANILIST_GRAPHQL = "https://graphql.anilist.co";

export interface JikanAnime {
  mal_id: number;
  title: string;
  images: { jpg: { image_url: string; large_image_url?: string } };
  synopsis: string | null;
  episodes: number | null;
  type: string | null;
  status: string | null;
  score: number | null;
}

export interface JikanManga {
  mal_id: number;
  title: string;
  images: { jpg: { image_url: string; large_image_url?: string } };
  synopsis: string | null;
  chapters: number | null;
  volumes: number | null;
  type: string | null;
  status: string | null;
  score: number | null;
}

interface AniListMediaItem {
  id: number;
  idMal: number | null;
  title: { romaji: string | null; english: string | null } | null;
  coverImage: { large: string | null; medium: string | null } | null;
  description: string | null;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  format: string | null;
  countryOfOrigin: string | null;
  status: string | null;
  averageScore: number | null;
}

function stripHtml(html: string | null): string | null {
  if (!html) return null;
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchAniList(
  query: string,
  type: "ANIME" | "MANGA",
  limit = 10
): Promise<AniListMediaItem[]> {
  const graphqlQuery = `
    query ($search: String, $type: MediaType, $perPage: Int) {
      Page(perPage: $perPage) {
        media(search: $search, type: $type, isAdult: false) {
          id
          idMal
          title { romaji english }
          coverImage { large medium }
          description(asHtml: false)
          episodes
          chapters
          volumes
          format
          countryOfOrigin
          status
          averageScore
        }
      }
    }
  `;

  const res = await fetch(ANILIST_GRAPHQL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: graphqlQuery,
      variables: { search: query, type, perPage: limit },
    }),
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`AniList API request failed (${res.status})`);
  }

  const json = (await res.json()) as {
    data?: { Page?: { media?: AniListMediaItem[] } };
  };

  return Array.isArray(json.data?.Page?.media) ? json.data.Page.media : [];
}

function mapAniListToAnime(item: AniListMediaItem): JikanAnime | null {
  const malId = item.idMal ?? item.id;
  if (!Number.isInteger(malId) || malId <= 0) return null;
  const imageUrl = item.coverImage?.large || item.coverImage?.medium || "";
  return {
    mal_id: malId,
    title: item.title?.english || item.title?.romaji || "Untitled",
    images: {
      jpg: {
        image_url: imageUrl,
        large_image_url: item.coverImage?.large || undefined,
      },
    },
    synopsis: stripHtml(item.description),
    episodes: item.episodes ?? null,
    type: item.format ?? null,
    status: item.status ?? null,
    score:
      item.averageScore != null
        ? Number((item.averageScore / 10).toFixed(1))
        : null,
  };
}

function mapAniListToManga(item: AniListMediaItem): JikanManga | null {
  const malId = item.idMal ?? item.id;
  if (!Number.isInteger(malId) || malId <= 0) return null;
  const imageUrl = item.coverImage?.large || item.coverImage?.medium || "";
  const typeLabel =
    item.countryOfOrigin === "KR"
      ? "Manhwa"
      : item.countryOfOrigin === "CN"
        ? "Manhua"
        : item.format ?? null;

  return {
    mal_id: malId,
    title: item.title?.english || item.title?.romaji || "Untitled",
    images: {
      jpg: {
        image_url: imageUrl,
        large_image_url: item.coverImage?.large || undefined,
      },
    },
    synopsis: stripHtml(item.description),
    chapters: item.chapters ?? null,
    volumes: item.volumes ?? null,
    type: typeLabel,
    status: item.status ?? null,
    score:
      item.averageScore != null
        ? Number((item.averageScore / 10).toFixed(1))
        : null,
  };
}

export async function searchAnime(
  query: string,
  limit = 10
): Promise<JikanAnime[]> {
  try {
    const res = await fetch(
      `${JIKAN_BASE}/anime?q=${encodeURIComponent(query)}&limit=${limit}&sfw=true`,
      { signal: AbortSignal.timeout(4500), next: { revalidate: 3600 } }
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch {
    // Fall back to AniList below
  }

  const aniListResults = await searchAniList(query, "ANIME", limit);
  return aniListResults
    .map(mapAniListToAnime)
    .filter((item): item is JikanAnime => item !== null);
}

export async function searchManga(
  query: string,
  limit = 10
): Promise<JikanManga[]> {
  try {
    const res = await fetch(
      `${JIKAN_BASE}/manga?q=${encodeURIComponent(query)}&limit=${limit}&sfw=true`,
      { signal: AbortSignal.timeout(4500), next: { revalidate: 3600 } }
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch {
    // Fall back to AniList below
  }

  const aniListResults = await searchAniList(query, "MANGA", limit);
  return aniListResults
    .map(mapAniListToManga)
    .filter((item): item is JikanManga => item !== null);
}
