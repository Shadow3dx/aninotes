import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PUBLIC_AUTHOR_SELECT, publishedPostWhere } from "@/lib/posts";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();

  if (!q || q.length === 0) {
    return NextResponse.json([]);
  }

  const posts = await prisma.post.findMany({
    where: {
      AND: [
        publishedPostWhere(),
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
    orderBy: { publishedAt: "desc" },
    take: 20,
  });

  return NextResponse.json(posts);
}
