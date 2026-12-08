import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Calendar, User as UserIcon, Film, BookOpen, Clock, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrackingStatsBar } from "@/components/tracking/tracking-stats-bar";
import { ProfileEntryGrid } from "@/components/tracking/profile-entry-grid";
import { ScoreDistributionChart } from "@/components/tracking/score-distribution-chart";
import { ProfileFavorites } from "@/components/tracking/profile-favorites";
import { ProfileStatsOverview } from "@/components/tracking/profile-stats-overview";
import { ProfileActivityTimeline } from "@/components/tracking/profile-activity-timeline";
import { HistoryLog } from "@/components/tracking/history-log";
import { ProfileCommentSection } from "@/components/profile-comments/profile-comment-section";
import { SendMessageButton } from "@/components/messages/send-message-button";
import { FollowButton } from "@/components/profile/follow-button";
import { formatDate } from "@/lib/utils";
import type { TrackingStats } from "@/types";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

async function getUser(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      bio: true,
      createdAt: true,
    },
  });
}

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const user = await getUser(username);
  if (!user) return { title: "User Not Found" };
  return {
    title: `${user.name} (@${user.username})`,
    description: user.bio || `${user.name}'s anime and manga list on AniNotes`,
  };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const user = await getUser(username);
  if (!user) notFound();

  const [animeEntries, mangaEntries, followerCount, followingCount, entryHistory] =
    await Promise.all([
      prisma.animeEntry.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.mangaEntry.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.follow.count({ where: { followingId: user.id } }),
      prisma.follow.count({ where: { followerId: user.id } }),
      prisma.entryHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
    ]);

  const scoredAnime = animeEntries.filter((e) => e.score !== null);
  const animeStats: TrackingStats = {
    total: animeEntries.length,
    watching: animeEntries.filter((e) => e.status === "WATCHING").length,
    completed: animeEntries.filter((e) => e.status === "COMPLETED").length,
    onHold: animeEntries.filter((e) => e.status === "ON_HOLD").length,
    dropped: animeEntries.filter((e) => e.status === "DROPPED").length,
    planTo: animeEntries.filter((e) => e.status === "PLAN_TO_WATCH").length,
    avgScore:
      scoredAnime.length > 0
        ? scoredAnime.reduce((sum, e) => sum + (e.score ?? 0), 0) /
          scoredAnime.length
        : null,
    totalProgress: animeEntries.reduce((sum, e) => sum + e.episodesWatched, 0),
  };

  const scoredManga = mangaEntries.filter((e) => e.score !== null);
  const mangaStats: TrackingStats = {
    total: mangaEntries.length,
    watching: mangaEntries.filter((e) => e.status === "READING").length,
    completed: mangaEntries.filter((e) => e.status === "COMPLETED").length,
    onHold: mangaEntries.filter((e) => e.status === "ON_HOLD").length,
    dropped: mangaEntries.filter((e) => e.status === "DROPPED").length,
    planTo: mangaEntries.filter((e) => e.status === "PLAN_TO_READ").length,
    avgScore:
      scoredManga.length > 0
        ? scoredManga.reduce((sum, e) => sum + (e.score ?? 0), 0) /
          scoredManga.length
        : null,
    totalProgress: mangaEntries.reduce((sum, e) => sum + e.chaptersRead, 0),
  };

  const totalEpisodesWatched = animeEntries.reduce(
    (sum, e) => sum + e.episodesWatched,
    0
  );
  const daysWatched = ((totalEpisodesWatched * 24) / 1440).toFixed(1);
  const totalChaptersRead = mangaEntries.reduce(
    (sum, e) => sum + e.chaptersRead,
    0
  );
  const totalVolumesRead = mangaEntries.reduce(
    (sum, e) => sum + e.volumesRead,
    0
  );
  const allScored = [...scoredAnime, ...scoredManga];
  const avgScore =
    allScored.length > 0
      ? allScored.reduce((sum, e) => sum + (e.score ?? 0), 0) / allScored.length
      : null;

  const animeFavorites = animeEntries.filter((e) => e.isFavorite);
  const mangaFavorites = mangaEntries.filter((e) => e.isFavorite);
  const favoriteItems = [
    ...animeFavorites.map((e) => ({ entry: e, mediaKind: "anime" as const })),
    ...mangaFavorites.map((e) => ({ entry: e, mediaKind: "manga" as const })),
  ];
  const bannerCoverUrl =
    favoriteItems.find((f) => f.entry.imageUrl)?.entry.imageUrl ??
    animeEntries.find((e) => e.imageUrl)?.imageUrl ??
    null;

  const recentActivity = [
    ...animeEntries.map((e) => ({
      id: e.id,
      title: e.title,
      imageUrl: e.imageUrl,
      status: e.status,
      score: e.score,
      updatedAt: e.updatedAt.toISOString(),
      mediaKind: "anime" as const,
    })),
    ...mangaEntries.map((e) => ({
      id: e.id,
      title: e.title,
      imageUrl: e.imageUrl,
      status: e.status,
      score: e.score,
      updatedAt: e.updatedAt.toISOString(),
      mediaKind: "manga" as const,
    })),
  ]
    .sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 8);

  const session = await auth();
  const isLoggedIn = !!session?.user?.id;
  const isProfileOwner = session?.user?.id === user.id;

  const isFollowing =
    isLoggedIn && !isProfileOwner
      ? !!(await prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: session!.user!.id!,
              followingId: user.id,
            },
          },
        }))
      : false;

  const rawProfileComments = await prisma.profileComment.findMany({
    where: { profileId: user.id },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, username: true, image: true } } },
  });

  interface CommentNode {
    id: string;
    body: string;
    userName: string;
    userImage: string | null;
    username: string;
    createdAt: string;
    isAuthor: boolean;
    replies: CommentNode[];
  }

  function buildCommentTree(parentId: string | null): CommentNode[] {
    return rawProfileComments
      .filter((c) => c.parentId === parentId)
      .map((c) => ({
        id: c.id,
        body: c.body,
        userName: c.user.name,
        userImage: c.user.image,
        username: c.user.username,
        createdAt: c.createdAt.toISOString(),
        isAuthor: c.userId === session?.user?.id,
        replies: buildCommentTree(c.id),
      }));
  }
  const profileComments = buildCommentTree(null);

  const serializedAnime = JSON.parse(JSON.stringify(animeEntries));
  const serializedManga = JSON.parse(JSON.stringify(mangaEntries));
  const serializedFavorites = JSON.parse(JSON.stringify(favoriteItems));

  return (
    <Container className="py-8">
      {/* Atmospheric Profile Hero Banner */}
      <Card className="mb-8 overflow-hidden border-border/60">
        <div className="relative h-32 overflow-hidden bg-gradient-to-r from-primary/25 via-manga-indigo/25 to-anime-sky/20 sm:h-40">
          {bannerCoverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bannerCoverUrl}
              alt=""
              className="h-full w-full scale-110 object-cover opacity-55 blur-xl"
            />
          )}
          <div className="bg-screentone pointer-events-none absolute inset-0 opacity-[0.08]" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
        </div>

        <div className="relative -mt-10 flex flex-col items-center gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name}
              className="h-20 w-20 flex-shrink-0 rounded-2xl border-4 border-card object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl border-4 border-card bg-primary/15 shadow-lg">
              <UserIcon className="h-10 w-10 text-primary" />
            </div>
          )}

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-extrabold">{user.name}</h1>
                <p className="text-sm text-muted-foreground">@{user.username}</p>
              </div>
              {isProfileOwner && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link href="/my-list">
                    <Button variant="outline" size="sm">
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Manage My List
                    </Button>
                  </Link>
                  <Link href="/my-list/search">
                    <Button size="sm">
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      Add Entry
                    </Button>
                  </Link>
                </div>
              )}
              {isLoggedIn && !isProfileOwner && (
                <div className="flex items-center gap-2">
                  <FollowButton targetUserId={user.id} initialFollowing={isFollowing} />
                  <SendMessageButton recipientId={user.id} />
                </div>
              )}
            </div>

            {user.bio && (
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{user.bio}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:justify-start">
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {followerCount}{" "}
                <span className="font-sans font-normal text-muted-foreground">
                  followers
                </span>
              </span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {followingCount}{" "}
                <span className="font-sans font-normal text-muted-foreground">
                  following
                </span>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-primary" />
                {daysWatched} days watched
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Joined {formatDate(user.createdAt)}
              </span>
              <span className="flex items-center gap-1">
                <Film className="h-3 w-3 text-anime-sky" />
                {animeEntries.length} anime
              </span>
              <span className="flex items-center gap-1">
                <BookOpen className="h-3 w-3 text-manga-indigo" />
                {mangaEntries.length} manga
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Consolidated Top-Level Profile Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="flex w-full justify-start overflow-x-auto no-scrollbar sm:w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="anime">Anime ({animeEntries.length})</TabsTrigger>
          <TabsTrigger value="manga">Manga ({mangaEntries.length})</TabsTrigger>
          <TabsTrigger value="guestbook">
            Guestbook ({rawProfileComments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <ProfileStatsOverview
            totalEntries={animeEntries.length + mangaEntries.length}
            totalEpisodesWatched={totalEpisodesWatched}
            totalChaptersRead={totalChaptersRead}
            totalVolumesRead={totalVolumesRead}
            avgScore={avgScore}
          />

          <ProfileFavorites items={serializedFavorites} />

          <ScoreDistributionChart scores={allScored.map((e) => e.score)} />

          <ProfileActivityTimeline entries={recentActivity} />

          <HistoryLog
            entries={entryHistory.map((h) => ({
              id: h.id,
              entryType: h.entryType,
              entryTitle: h.entryTitle,
              field: h.field,
              oldValue: h.oldValue,
              newValue: h.newValue,
              createdAt: h.createdAt.toISOString(),
            }))}
          />
        </TabsContent>

        <TabsContent value="anime" className="space-y-6">
          <TrackingStatsBar stats={animeStats} type="anime" />
          <ScoreDistributionChart scores={animeEntries.map((e) => e.score)} />
          <ProfileEntryGrid entries={serializedAnime} type="anime" />
        </TabsContent>

        <TabsContent value="manga" className="space-y-6">
          <TrackingStatsBar stats={mangaStats} type="manga" />
          <ScoreDistributionChart scores={mangaEntries.map((e) => e.score)} />
          <ProfileEntryGrid entries={serializedManga} type="manga" />
        </TabsContent>

        <TabsContent value="guestbook">
          <ProfileCommentSection
            profileId={user.id}
            comments={profileComments}
            isLoggedIn={isLoggedIn}
            isProfileOwner={isProfileOwner}
          />
        </TabsContent>
      </Tabs>
    </Container>
  );
}
