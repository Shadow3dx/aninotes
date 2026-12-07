"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { StaggerContainer } from "@/components/motion/stagger-container";
import { Button } from "@/components/ui/button";
import { PostCard } from "./post-card";
import type { PostWithRelations } from "@/types";

interface PostGridProps {
  posts: PostWithRelations[];
  clearHref?: string;
}

export function PostGrid({ posts, clearHref = "/" }: PostGridProps) {
  if (posts.length === 0) {
    return (
      <div className="manga-panel rounded-2xl border-dashed p-12 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="font-display text-lg font-bold">No reviews found</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Try adjusting your medium or tag filters to explore more reviews.
        </p>
        <Link href={clearHref} className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Clear filters
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <StaggerContainer className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </StaggerContainer>
  );
}
