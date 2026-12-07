import { prisma } from "@/lib/prisma";
import { PUBLIC_AUTHOR_SELECT, publishedPostWhere } from "@/lib/posts";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeCdata(str: string): string {
  return str.replace(/]]>/g, "]]]]><![CDATA[>");
}

export async function GET() {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  const posts = await prisma.post.findMany({
    where: publishedPostWhere(),
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 50,
    include: { author: { select: PUBLIC_AUTHOR_SELECT } },
  });

  const items = posts
    .map((post) => {
      const fallbackDesc =
        post.reviewType === "MANGA"
          ? `${post.mangaTitle ?? "Manga"} Chapter ${post.chapterNumber ?? ""} - Rating: ${post.rating}/10`
          : `${post.animeTitle ?? "Anime"} ${post.season ?? ""} Episode ${post.episodeNumber ?? ""} - Rating: ${post.rating}/10`;
      const link = escapeXml(`${baseUrl}/posts/${post.slug}`);

      return `
    <item>
      <title><![CDATA[${safeCdata(post.title)}]]></title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description><![CDATA[${safeCdata(post.excerpt || fallbackDesc)}]]></description>
      <pubDate>${(post.publishedAt ?? post.publishAt ?? post.createdAt).toUTCString()}</pubDate>
      <dc:creator>${escapeXml(post.author.name)}</dc:creator>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>AniNotes - Anime Episode Reviews</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Personal anime episode reviews and opinions</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
