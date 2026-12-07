"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Tag } from "@prisma/client";

interface TagRowProps {
  tags: Tag[];
  activeTag?: string;
  activeType?: string;
}

function buildHref(tagSlug?: string, activeType?: string) {
  const params = new URLSearchParams();
  if (tagSlug) params.set("tag", tagSlug);
  if (activeType && activeType !== "ALL") params.set("type", activeType);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export function TagRow({ tags, activeTag, activeType }: TagRowProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
      <Link href={buildHref(undefined, activeType)} className="shrink-0">
        <Badge
          variant={!activeTag ? "default" : "secondary"}
          className={cn(
            "cursor-pointer rounded-md font-mono text-xs transition-colors",
            !activeTag
              ? "bg-primary text-primary-foreground"
              : "hover:bg-primary/15 hover:text-primary"
          )}
        >
          All Tags
        </Badge>
      </Link>
      {tags.map((tag) => {
        const isActive = activeTag === tag.slug;
        return (
          <Link
            key={tag.id}
            href={buildHref(tag.slug, activeType)}
            className="shrink-0"
          >
            <Badge
              variant={isActive ? "default" : "secondary"}
              className={cn(
                "cursor-pointer rounded-md font-mono text-xs transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-primary/15 hover:text-primary"
              )}
            >
              #{tag.name}
            </Badge>
          </Link>
        );
      })}
    </div>
  );
}
