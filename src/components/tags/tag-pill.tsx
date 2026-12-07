"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TagPillProps {
  name: string;
  slug: string;
  active?: boolean;
  asLink?: boolean;
}

export function TagPill({ name, slug, active, asLink = true }: TagPillProps) {
  const router = useRouter();

  const badge = (
    <Badge
      variant={active ? "default" : "secondary"}
      className={cn(
        "cursor-pointer rounded-md font-mono text-[11px] font-medium transition-colors hover:bg-primary/15 hover:text-primary",
        active && "hover:bg-primary hover:text-primary-foreground"
      )}
      onClick={
        asLink
          ? undefined
          : (e) => {
              e.preventDefault();
              e.stopPropagation();
              router.push(`/tags/${slug}`);
            }
      }
      onKeyDown={
        asLink
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                router.push(`/tags/${slug}`);
              }
            }
      }
      role={asLink ? undefined : "link"}
      tabIndex={asLink ? undefined : 0}
    >
      #{name}
    </Badge>
  );

  if (!asLink) {
    return badge;
  }

  return <Link href={`/tags/${slug}`}>{badge}</Link>;
}
