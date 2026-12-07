"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, Clock, Tv, BookOpen } from "lucide-react";
import {
  fadeIn,
  cardHover,
  cardTap,
  getReducedMotionVariants,
} from "@/lib/motion";
import { formatDate, readingTime, cn } from "@/lib/utils";
import { ReviewMetadata } from "./review-metadata";
import { RatingDisplay } from "./rating-display";
import { TagPill } from "@/components/tags/tag-pill";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PostWithRelations } from "@/types";

interface PostCardProps {
  post: PostWithRelations;
}

export function PostCard({ post }: PostCardProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const maxVisibleTags = 3;
  const visibleTags = post.tags.slice(0, maxVisibleTags);
  const extraTagCount = post.tags.length - maxVisibleTags;

  const isManga = post.reviewType === "MANGA";
  const unitLabel = isManga
    ? `MANGA${post.chapterNumber != null ? ` • Ch. ${post.chapterNumber}` : ""}`
    : `ANIME${post.episodeNumber != null ? ` • E${post.episodeNumber}` : ""}`;
  const seriesTitle = isManga ? post.mangaTitle : post.animeTitle;
  const variants = shouldReduceMotion ? getReducedMotionVariants(fadeIn) : fadeIn;

  return (
    <motion.div
      variants={variants}
      whileHover={shouldReduceMotion ? undefined : cardHover}
      whileTap={shouldReduceMotion ? undefined : cardTap}
      className="h-full"
    >
      <Link href={`/posts/${post.slug}`} className="group block h-full">
        <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border/60 bg-card transition-colors hover:border-primary/45">
          {/* Uniform aspect-video Thumbnail */}
          <div className="relative aspect-video overflow-hidden bg-muted">
            {post.coverImage ? (
              <Image
                src={post.coverImage}
                alt={post.title}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            ) : (
              <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-card to-manga-indigo/15 p-4 text-center">
                <div className="bg-screentone pointer-events-none absolute inset-0 opacity-[0.06]" />
                {isManga ? (
                  <BookOpen className="relative mb-1.5 h-7 w-7 text-manga-indigo" />
                ) : (
                  <Tv className="relative mb-1.5 h-7 w-7 text-anime-sky" />
                )}
                <span className="relative line-clamp-1 text-xs font-semibold text-foreground/75">
                  {seriesTitle ?? post.title}
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

            {/* Top-left frosted medium & unit pill */}
            <span
              className={cn(
                "absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border bg-black/70 px-2 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-md",
                isManga ? "border-manga-indigo/60" : "border-anime-sky/60"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isManga ? "bg-manga-indigo" : "bg-anime-sky"
                )}
              />
              {unitLabel}
            </span>

            {/* Bottom-right Score Crest */}
            <RatingDisplay
              rating={post.rating}
              variant="crest"
              size="sm"
              className="absolute bottom-2.5 right-2.5"
            />
          </div>

          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              {/* Review metadata eyebrow */}
              <ReviewMetadata
                reviewType={post.reviewType}
                animeTitle={post.animeTitle}
                episodeNumber={post.episodeNumber}
                season={post.season}
                mangaTitle={post.mangaTitle}
                chapterNumber={post.chapterNumber}
                rating={post.rating}
                showRating={false}
              />

              {/* Title */}
              <h3 className="mt-2.5 line-clamp-2 font-display text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-primary">
                {post.title}
              </h3>

              {/* Excerpt */}
              {post.excerpt && (
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                  {post.excerpt}
                </p>
              )}
            </div>

            <div>
              {/* Tags */}
              {post.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {visibleTags.map(({ tag }) => (
                    <TagPill key={tag.id} name={tag.name} slug={tag.slug} asLink={false} />
                  ))}
                  {extraTagCount > 0 && (
                    <span className="font-mono text-xs text-muted-foreground">
                      +{extraTagCount}
                    </span>
                  )}
                </div>
              )}

              {/* Footer: author + date + reading time */}
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/40 pt-3 text-xs text-muted-foreground">
                <span
                  role="link"
                  tabIndex={0}
                  className="flex cursor-pointer items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    router.push(`/profile/${post.author.username}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                      router.push(`/profile/${post.author.username}`);
                    }
                  }}
                >
                  <UserAvatar name={post.author.name} image={post.author.image} size="xs" />
                  {post.author.name}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(post.publishedAt ?? post.createdAt)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {readingTime(post.contentMarkdown)}
                </span>
              </div>
            </div>
          </div>
        </article>
      </Link>
    </motion.div>
  );
}
