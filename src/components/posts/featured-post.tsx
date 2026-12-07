"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, Clock, Tv, BookOpen, ArrowRight } from "lucide-react";
import { fadeInUp, getReducedMotionVariants } from "@/lib/motion";
import { formatDate, readingTime } from "@/lib/utils";
import { ReviewMetadata } from "./review-metadata";
import { RatingDisplay } from "./rating-display";
import { TagPill } from "@/components/tags/tag-pill";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PostWithRelations } from "@/types";

interface FeaturedPostProps {
  post: PostWithRelations;
}

export function FeaturedPost({ post }: FeaturedPostProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const isManga = post.reviewType === "MANGA";
  const seriesTitle = isManga ? post.mangaTitle : post.animeTitle;
  const variants = shouldReduceMotion ? getReducedMotionVariants(fadeInUp) : fadeInUp;

  return (
    <motion.div variants={variants} initial="hidden" animate="visible">
      <Link href={`/posts/${post.slug}`} className="group block">
        <article className="manga-panel overflow-hidden rounded-2xl">
          <div className="grid gap-0 md:grid-cols-2">
            {/* Cover Image / Stylized Key-Visual Placeholder */}
            <div className="relative aspect-video overflow-hidden md:aspect-auto md:min-h-[300px]">
              {post.coverImage ? (
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
              ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-primary/20 via-background to-manga-indigo/20 p-6 text-center">
                  <div className="bg-screentone pointer-events-none absolute inset-0 opacity-[0.06]" />
                  {isManga ? (
                    <BookOpen className="relative mb-2 h-10 w-10 text-manga-indigo" />
                  ) : (
                    <Tv className="relative mb-2 h-10 w-10 text-anime-sky" />
                  )}
                  <p className="relative line-clamp-2 font-display text-lg font-bold text-foreground/80">
                    {seriesTitle ?? post.title}
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

              {/* Floating Top-Left Pickup Ribbon */}
              <span className="absolute left-3.5 top-3.5 rounded-md bg-primary/90 px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-primary-foreground backdrop-blur-md">
                特集 • PICK UP
              </span>

              {/* Floating Bottom-Right Score Crest */}
              <RatingDisplay
                rating={post.rating}
                variant="crest"
                size="lg"
                className="absolute bottom-3.5 right-3.5"
              />
            </div>

            {/* Content */}
            <div className="flex flex-col justify-between p-6 md:p-8">
              <div>
                <ReviewMetadata
                  reviewType={post.reviewType}
                  animeTitle={post.animeTitle}
                  episodeNumber={post.episodeNumber}
                  season={post.season}
                  mangaTitle={post.mangaTitle}
                  chapterNumber={post.chapterNumber}
                  rating={post.rating}
                  size="md"
                  showRating={false}
                />

                <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight transition-colors group-hover:text-primary md:text-3xl">
                  {post.title}
                </h2>

                {post.excerpt && (
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {post.excerpt}
                  </p>
                )}

                {post.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {post.tags.map(({ tag }) => (
                      <TagPill key={tag.id} name={tag.name} slug={tag.slug} asLink={false} />
                    ))}
                  </div>
                )}
              </div>

              {/* Meta Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    role="link"
                    tabIndex={0}
                    className="flex cursor-pointer items-center gap-1.5 font-semibold text-foreground transition-colors hover:text-primary"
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
                    <UserAvatar name={post.author.name} image={post.author.image} size="sm" />
                    {post.author.name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(post.publishedAt ?? post.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {readingTime(post.contentMarkdown)}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  Read Review
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </div>
        </article>
      </Link>
    </motion.div>
  );
}
