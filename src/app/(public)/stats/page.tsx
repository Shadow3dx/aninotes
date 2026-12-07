import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Container } from "@/components/layout/container";
import { GlobalStatsCards } from "@/components/stats/global-stats-cards";
import { LeaderboardTable } from "@/components/stats/leaderboard-table";
import { PopularTitles } from "@/components/stats/popular-titles";
import type { PublicMediaEntry } from "@/types";

export const metadata = {
  title: "Stats & Leaderboard",
};

export default async function StatsPage() {
  const session = await auth();
  const currentUsername = session?.user?.username;

  // Global stats
  const [
    totalUsers,
    totalAnimeTracked,
    totalMangaTracked,
    totalReviews,
    episodesAgg,
    chaptersAgg,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.animeEntry.count(),
    prisma.mangaEntry.count(),
    prisma.post.count({ where: { status: "PUBLISHED" } }),
    prisma.animeEntry.aggregate({ _sum: { episodesWatched: true } }),
    prisma.mangaEntry.aggregate({ _sum: { chaptersRead: true } }),
  ]);

  // Popular anime (most tracked)
  const popularAnimeRaw = await prisma.animeEntry.groupBy({
    by: ["malId", "title", "imageUrl"],
    _count: true,
    orderBy: { _count: { malId: "desc" } },
    take: 10,
  });
  // Fetch catalog-only metadata for each popular anime (never user-private fields)
  const popularAnimeMalIds = popularAnimeRaw.map((e) => e.malId);
  const popularAnimeEntries: PublicMediaEntry[] = popularAnimeMalIds.length
    ? await prisma.animeEntry.findMany({
        where: { malId: { in: popularAnimeMalIds } },
        distinct: ["malId"],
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
      })
    : [];
  const animeEntryMap = new Map(popularAnimeEntries.map((e) => [e.malId, e]));
  const popularAnime = popularAnimeRaw.map((e) => ({
    title: e.title,
    imageUrl: e.imageUrl,
    count: e._count,
    entry: animeEntryMap.get(e.malId) ?? null,
  }));

  // Popular manga (most tracked)
  const popularMangaRaw = await prisma.mangaEntry.groupBy({
    by: ["malId", "title", "imageUrl"],
    _count: true,
    orderBy: { _count: { malId: "desc" } },
    take: 10,
  });
  // Fetch catalog-only metadata for each popular manga (never user-private fields)
  const popularMangaMalIds = popularMangaRaw.map((e) => e.malId);
  const popularMangaEntries: PublicMediaEntry[] = popularMangaMalIds.length
    ? await prisma.mangaEntry.findMany({
        where: { malId: { in: popularMangaMalIds } },
        distinct: ["malId"],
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
      })
    : [];
  const mangaEntryMap = new Map(popularMangaEntries.map((e) => [e.malId, e]));
  const popularManga = popularMangaRaw.map((e) => ({
    title: e.title,
    imageUrl: e.imageUrl,
    count: e._count,
    entry: mangaEntryMap.get(e.malId) ?? null,
  }));

  // Leaderboard: most entries (combined anime + manga)
  const [animeCountsByUser, mangaCountsByUser] = await Promise.all([
    prisma.animeEntry.groupBy({ by: ["userId"], _count: true }),
    prisma.mangaEntry.groupBy({ by: ["userId"], _count: true }),
  ]);
  const combinedCounts = new Map<string, number>();
  for (const row of animeCountsByUser) {
    combinedCounts.set(row.userId, (combinedCounts.get(row.userId) ?? 0) + row._count);
  }
  for (const row of mangaCountsByUser) {
    combinedCounts.set(row.userId, (combinedCounts.get(row.userId) ?? 0) + row._count);
  }
  const topEntryPairs = [...combinedCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  const topEntryUsers = topEntryPairs.length
    ? await prisma.user.findMany({
        where: { id: { in: topEntryPairs.map(([id]) => id) } },
        select: { id: true, username: true, name: true, image: true },
      })
    : [];
  const topEntryUserMap = new Map(topEntryUsers.map((u) => [u.id, u]));
  const leaderboardEntries = topEntryPairs
    .map(([userId, count]) => {
      const u = topEntryUserMap.get(userId);
      return u
        ? { username: u.username, name: u.name, image: u.image, value: count }
        : null;
    })
    .filter(Boolean) as { username: string; name: string; image: string | null; value: number }[];

  // Leaderboard: most episodes watched
  const topWatchers = await prisma.animeEntry.groupBy({
    by: ["userId"],
    _sum: { episodesWatched: true },
    orderBy: { _sum: { episodesWatched: "desc" } },
    take: 10,
  });
  const watcherUserIds = topWatchers.map((w) => w.userId);
  const watcherUsers = await prisma.user.findMany({
    where: { id: { in: watcherUserIds } },
    select: { id: true, username: true, name: true, image: true },
  });
  const watcherMap = new Map(watcherUsers.map((u) => [u.id, u]));
  const leaderboardEpisodes = topWatchers
    .map((w) => {
      const user = watcherMap.get(w.userId);
      return user
        ? {
            username: user.username,
            name: user.name,
            image: user.image,
            value: w._sum.episodesWatched ?? 0,
          }
        : null;
    })
    .filter(Boolean) as { username: string; name: string; image: string | null; value: number }[];

  // Leaderboard: most reviews written
  const topReviewers = await prisma.post.groupBy({
    by: ["authorId"],
    where: { status: "PUBLISHED" },
    _count: true,
    orderBy: { _count: { authorId: "desc" } },
    take: 10,
  });
  const reviewerUserIds = topReviewers.map((r) => r.authorId);
  const reviewerUsers = await prisma.user.findMany({
    where: { id: { in: reviewerUserIds } },
    select: { id: true, username: true, name: true, image: true },
  });
  const reviewerMap = new Map(reviewerUsers.map((u) => [u.id, u]));
  const leaderboardReviews = topReviewers
    .map((r) => {
      const user = reviewerMap.get(r.authorId);
      return user
        ? {
            username: user.username,
            name: user.name,
            image: user.image,
            value: r._count,
          }
        : null;
    })
    .filter(Boolean) as { username: string; name: string; image: string | null; value: number }[];

  // Leaderboard: most chapters read
  const topReaders = await prisma.mangaEntry.groupBy({
    by: ["userId"],
    _sum: { chaptersRead: true },
    orderBy: { _sum: { chaptersRead: "desc" } },
    take: 10,
  });
  const readerUserIds = topReaders.map((r) => r.userId);
  const readerUsers = readerUserIds.length
    ? await prisma.user.findMany({
        where: { id: { in: readerUserIds } },
        select: { id: true, username: true, name: true, image: true },
      })
    : [];
  const readerMap = new Map(readerUsers.map((u) => [u.id, u]));
  const leaderboardChapters = topReaders
    .map((r) => {
      const user = readerMap.get(r.userId);
      return user
        ? {
            username: user.username,
            name: user.name,
            image: user.image,
            value: r._sum.chaptersRead ?? 0,
          }
        : null;
    })
    .filter(Boolean) as { username: string; name: string; image: string | null; value: number }[];

  return (
    <Container className="py-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
            Community Pulse
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">
            Community Stats
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Global statistics and leaderboards across AniNotes
          </p>
        </div>

        {/* Global Stats */}
        <GlobalStatsCards
          totalUsers={totalUsers}
          totalAnimeTracked={totalAnimeTracked}
          totalMangaTracked={totalMangaTracked}
          totalReviews={totalReviews}
          totalEpisodesWatched={episodesAgg._sum.episodesWatched ?? 0}
          totalChaptersRead={chaptersAgg._sum.chaptersRead ?? 0}
        />

        {/* Popular Titles (full-width ranked shelves) */}
        <div className="space-y-6">
          <PopularTitles
            title="Most Popular Anime"
            mediaType="anime"
            entries={JSON.parse(JSON.stringify(popularAnime))}
          />
          <PopularTitles
            title="Most Popular Manga"
            mediaType="manga"
            entries={JSON.parse(JSON.stringify(popularManga))}
          />
        </div>

        {/* Leaderboards */}
        <div className="grid gap-6 md:grid-cols-2">
          <LeaderboardTable
            title="Most Entries"
            entries={leaderboardEntries}
            valueLabel="entries"
            currentUsername={currentUsername}
          />
          <LeaderboardTable
            title="Most Episodes Watched"
            entries={leaderboardEpisodes}
            valueLabel="eps"
            currentUsername={currentUsername}
          />
          <LeaderboardTable
            title="Most Chapters Read"
            entries={leaderboardChapters}
            valueLabel="ch"
            currentUsername={currentUsername}
          />
          <LeaderboardTable
            title="Most Reviews Written"
            entries={leaderboardReviews}
            valueLabel="reviews"
            currentUsername={currentUsername}
          />
        </div>
      </div>
    </Container>
  );
}
