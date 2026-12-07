import type { Prisma } from "@prisma/client";

export const PUBLIC_AUTHOR_SELECT = {
  id: true,
  name: true,
  username: true,
  image: true,
} as const;

export function publishedPostWhere(now: Date = new Date()): Prisma.PostWhereInput {
  return {
    OR: [
      { status: "PUBLISHED" },
      {
        status: "SCHEDULED",
        publishAt: { lte: now },
      },
    ],
  };
}

export function isPostPubliclyVisible(
  post: { status: string; publishAt: Date | null },
  now: Date = new Date()
): boolean {
  if (post.status === "PUBLISHED") return true;
  if (post.status === "SCHEDULED" && post.publishAt && post.publishAt <= now) {
    return true;
  }
  return false;
}
