"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requireAuth } from "@/lib/auth-helpers";
import { isPostPubliclyVisible } from "@/lib/posts";
import { createNotification } from "@/lib/notifications";
import { z } from "zod";

const addCommentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(2000),
  authorName: z.string().min(1, "Name is required").max(100),
  postId: z.string().min(1),
  parentId: z.string().optional(),
});

export async function addComment(formData: FormData) {
  const data = addCommentSchema.parse({
    body: formData.get("body"),
    authorName: formData.get("authorName"),
    postId: formData.get("postId"),
    parentId: formData.get("parentId") || undefined,
  });

  // Verify post exists and is publicly visible
  const post = await prisma.post.findUnique({
    where: { id: data.postId },
    select: { slug: true, status: true, publishAt: true, authorId: true, title: true },
  });
  if (!post || !isPostPubliclyVisible(post)) {
    throw new Error("Post not found");
  }

  // If replying, verify parent comment exists and belongs to same post
  if (data.parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: data.parentId },
      select: { postId: true },
    });
    if (!parent || parent.postId !== data.postId) {
      throw new Error("Parent comment not found");
    }
  }

  // If user is logged in, attach their userId
  const session = await auth();

  await prisma.comment.create({
    data: {
      body: data.body,
      authorName: data.authorName,
      postId: data.postId,
      parentId: data.parentId ?? null,
      userId: session?.user?.id ?? null,
    },
  });

  // Notify post author
  if (post.authorId) {
    await createNotification({
      userId: post.authorId,
      type: "COMMENT",
      relatedUserId: session?.user?.id ?? undefined,
      relatedPostId: post.slug,
      body: `${data.authorName} commented on "${post.title}"`,
    });
  }

  revalidatePath(`/posts/${post.slug}`);
  return { success: true };
}

export async function deleteComment(commentId: string) {
  const session = await requireAuth();

  const [currentUser, comment] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user!.id },
      select: { role: true },
    }),
    prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        userId: true,
        post: { select: { slug: true } },
      },
    }),
  ]);

  if (!comment) throw new Error("Comment not found");

  const isStaff = !!currentUser && ["ADMIN", "EDITOR"].includes(currentUser.role);
  const isOwner = comment.userId !== null && comment.userId === session.user!.id;

  if (!isStaff && !isOwner) {
    throw new Error("Forbidden");
  }

  await prisma.comment.delete({ where: { id: commentId } });

  revalidatePath(`/posts/${comment.post.slug}`);
  revalidatePath("/admin");
  return { success: true };
}
