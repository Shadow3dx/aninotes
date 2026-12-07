import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { PUBLIC_AUTHOR_SELECT, publishedPostWhere } from "@/lib/posts";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/search/search-bar";
import { PostGrid } from "@/components/posts/post-grid";
import { TagPill } from "@/components/tags/tag-pill";
import { cn } from "@/lib/utils";
import type { PostWithRelations } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string; type?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const q = params.q?.trim();
  const rawType = params.type?.toUpperCase();
  const activeType =
    rawType === "ANIME" || rawType === "MANGA" ? rawType : "ALL";

  let posts: PostWithRelations[] = [];

  const popularTags = !q
    ? await prisma.tag.findMany({ orderBy: { name: "asc" }, take: 12 })
    : [];

  if (q) {
    posts = (await prisma.post.findMany({
      where: {
        AND: [
          publishedPostWhere(),
          ...(activeType !== "ALL" ? [{ reviewType: activeType }] : []),
          {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { animeTitle: { contains: q, mode: "insensitive" } },
              { mangaTitle: { contains: q, mode: "insensitive" } },
              { excerpt: { contains: q, mode: "insensitive" } },
            ],
          },
        ],
      },
      include: {
        author: { select: PUBLIC_AUTHOR_SELECT },
        tags: { include: { tag: true } },
        categories: { include: { category: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 20,
    })) as PostWithRelations[];
  }

  function typeHref(medium: "ALL" | "ANIME" | "MANGA") {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (medium !== "ALL") qs.set("type", medium);
    const str = qs.toString();
    return str ? `/search?${str}` : "/search";
  }

  return (
    <Container className="py-8">
      <div className="mb-8">
        <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
          Archive Lookup
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
          Search <span className="text-primary">Reviews</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          Find reviews by anime title, manga title, episode, or keywords.
        </p>
      </div>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="max-w-lg flex-1">
          <SearchBar defaultValue={q} />
        </div>
        {q && (
          <div className="inline-flex self-start rounded-xl border border-border/60 bg-surface-elevated p-1">
            {(["ALL", "ANIME", "MANGA"] as const).map((medium) => (
              <Link
                key={medium}
                href={typeHref(medium)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  activeType === medium
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {medium === "ALL" ? "All" : medium === "ANIME" ? "Anime" : "Manga"}
              </Link>
            ))}
          </div>
        )}
      </div>

      {q ? (
        <>
          <p className="mb-6 text-sm text-muted-foreground">
            {posts.length} result{posts.length !== 1 ? "s" : ""} for &quot;{q}&quot;
          </p>
          <PostGrid posts={posts} clearHref="/search" />
        </>
      ) : (
        <div className="manga-panel rounded-2xl p-8 text-center">
          <p className="text-base font-medium text-muted-foreground">
            Start typing to search anime or manga reviews, or jump in by tag:
          </p>
          {popularTags.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {popularTags.map((tag) => (
                <TagPill key={tag.id} name={tag.name} slug={tag.slug} />
              ))}
            </div>
          )}
        </div>
      )}
    </Container>
  );
}
