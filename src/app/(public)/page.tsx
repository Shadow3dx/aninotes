import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PUBLIC_AUTHOR_SELECT, publishedPostWhere } from "@/lib/posts";
import { Container } from "@/components/layout/container";
import { PostGrid } from "@/components/posts/post-grid";
import { FeaturedPost } from "@/components/posts/featured-post";
import { TagRow } from "@/components/tags/tag-row";
import { Pagination } from "@/components/shared/pagination";
import { cn } from "@/lib/utils";
import type { PostWithRelations } from "@/types";

const POSTS_PER_PAGE = 12;

interface HomePageProps {
  searchParams: Promise<{ page?: string; tag?: string; type?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const activeTag = params.tag;
  const rawType = params.type?.toUpperCase();
  const activeType =
    rawType === "ANIME" || rawType === "MANGA" ? rawType : "ALL";

  const where: Prisma.PostWhereInput = {
    ...publishedPostWhere(),
    ...(activeTag ? { tags: { some: { tag: { slug: activeTag } } } } : {}),
    ...(activeType !== "ALL" ? { reviewType: activeType } : {}),
  };

  const [posts, totalCount, tags] = await Promise.all([
    prisma.post.findMany({
      where,
      include: {
        author: { select: PUBLIC_AUTHOR_SELECT },
        tags: { include: { tag: true } },
        categories: { include: { category: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { publishAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * POSTS_PER_PAGE,
      take: POSTS_PER_PAGE,
    }),
    prisma.post.count({ where }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  const totalPages = Math.ceil(totalCount / POSTS_PER_PAGE);
  const featuredPost =
    page === 1 && !activeTag && activeType === "ALL"
      ? (posts[0] as PostWithRelations | undefined)
      : undefined;
  const gridPosts = featuredPost ? posts.slice(1) : posts;

  function mediumHref(type: "ALL" | "ANIME" | "MANGA") {
    const qs = new URLSearchParams();
    if (activeTag) qs.set("tag", activeTag);
    if (type !== "ALL") qs.set("type", type);
    const str = qs.toString();
    return str ? `/?${str}` : "/";
  }

  const paginationSearchParams: Record<string, string> = {};
  if (activeTag) paginationSearchParams.tag = activeTag;
  if (activeType !== "ALL") paginationSearchParams.type = activeType;

  return (
    <Container className="py-8">
      {/* Anime Zine Masthead */}
      <div className="relative mb-8 overflow-hidden rounded-2xl border border-border/60 bg-card p-6 sm:p-8">
        <div className="bg-screentone pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.06]" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span className="font-jp">特集</span>
              <span>•</span>
              <span>Seasonal Review Log</span>
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
              Latest <span className="text-primary">Reviews</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Honest thoughts on every anime episode and manga chapter.
            </p>
          </div>

          {/* All | Anime | Manga Filter Toggle */}
          <div className="inline-flex self-start rounded-xl border border-border/60 bg-surface-elevated p-1 md:self-auto">
            {(["ALL", "ANIME", "MANGA"] as const).map((medium) => {
              const active = activeType === medium;
              const label =
                medium === "ALL" ? "All" : medium === "ANIME" ? "Anime" : "Manga";
              return (
                <Link
                  key={medium}
                  href={mediumHref(medium)}
                  className={cn(
                    "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Tag filter */}
        <div className="relative mt-5">
          <TagRow tags={tags} activeTag={activeTag} activeType={activeType} />
        </div>
      </div>

      {/* Featured post */}
      {featuredPost && (
        <div className="mb-8">
          <FeaturedPost post={featuredPost as PostWithRelations} />
        </div>
      )}

      {featuredPost && gridPosts.length > 0 && (
        <div className="divider-sakura mb-8">
          <span>✦</span>
        </div>
      )}

      {/* Post grid */}
      <PostGrid posts={gridPosts as PostWithRelations[]} />

      {/* Pagination */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        searchParams={paginationSearchParams}
      />
    </Container>
  );
}
