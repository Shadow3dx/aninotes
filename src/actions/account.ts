"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requireRole } from "@/lib/auth-helpers";
import { httpUrlSchema } from "@/lib/validations/url";
import { z } from "zod";

const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  username: z.string().min(3, "Username must be at least 3 characters").max(30).regex(/^[a-zA-Z0-9_-]+$/, "Only letters, numbers, hyphens, and underscores"),
  bio: z.string().max(500).optional().default(""),
  image: httpUrlSchema.optional(),
});

export async function updateProfile(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const hasImageField = formData.has("image");
  const rawImage = hasImageField ? (formData.get("image") as string | null) ?? "" : undefined;

  const data = updateProfileSchema.parse({
    name: formData.get("name"),
    email: formData.get("email"),
    username: formData.get("username"),
    bio: formData.get("bio") || "",
    image: rawImage,
  });

  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { username: true, image: true },
  });
  if (!currentUser) throw new Error("User not found");

  // Check if email is taken by another user
  const existingEmail = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existingEmail && existingEmail.id !== session.user.id) {
    throw new Error("Email is already taken");
  }

  // Check if username is taken by another user
  const existingUsername = await prisma.user.findUnique({
    where: { username: data.username },
  });
  if (existingUsername && existingUsername.id !== session.user.id) {
    throw new Error("Username is already taken");
  }

  const nextImage = hasImageField ? (data.image || null) : currentUser.image;

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: data.name,
      email: data.email,
      username: data.username,
      bio: data.bio,
      ...(hasImageField && { image: nextImage }),
    },
  });

  revalidatePath("/admin");
  revalidatePath(`/profile/${currentUser.username}`);
  revalidatePath(`/profile/${data.username}`);
  revalidatePath("/my-list/settings");
  return {
    success: true,
    user: {
      name: data.name,
      email: data.email,
      username: data.username,
      image: nextImage,
    },
  };
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export async function changePassword(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = changePasswordSchema.parse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) throw new Error("User not found");

  const isValid = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!isValid) throw new Error("Current password is incorrect");

  const newHash = await bcrypt.hash(data.newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  revalidatePath("/admin");
  return { success: true };
}

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["ADMIN", "EDITOR", "READER"]).default("EDITOR"),
});

export async function createUser(formData: FormData) {
  await requireRole(["ADMIN"]);

  const data = createUserSchema.parse({
    name: formData.get("name"),
    email: formData.get("email"),
    username: formData.get("username"),
    password: formData.get("password"),
    role: formData.get("role") || "EDITOR",
  });

  const existingEmail = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existingEmail) throw new Error("Email is already taken");

  const existingUsername = await prisma.user.findUnique({
    where: { username: data.username },
  });
  if (existingUsername) throw new Error("Username is already taken");

  const passwordHash = await bcrypt.hash(data.password, 12);

  await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      username: data.username,
      passwordHash,
      role: data.role,
    },
  });

  revalidatePath("/admin/users");
  return { success: true };
}

export async function deleteUser(userId: string) {
  const { session } = await requireRole(["ADMIN"]);

  if (userId === session.user!.id) {
    throw new Error("You cannot delete your own account");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const postCount = await prisma.post.count({ where: { authorId: userId } });
  if (postCount > 0) {
    throw new Error(
      "Cannot delete a user who has authored posts. Delete or reassign their posts first."
    );
  }

  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/admin/users");
  return { success: true };
}
