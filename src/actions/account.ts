"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requireRole } from "@/lib/auth-helpers";
import { httpUrlSchema } from "@/lib/validations/url";
import { z } from "zod";

export type ActionResult<T = unknown> =
  | ({ success: true } & T)
  | { success: false; error: string };

const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Only letters, numbers, hyphens, and underscores"
    ),
  bio: z.string().max(500).optional().default(""),
  image: httpUrlSchema.optional(),
});

export async function updateProfile(
  formData: FormData
): Promise<
  ActionResult<{
    user: {
      name: string;
      email: string;
      username: string;
      image: string | null;
    };
  }>
> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "You must be signed in" };
    }

    const hasImageField = formData.has("image");
    const rawImage = hasImageField
      ? ((formData.get("image") as string | null) ?? "")
      : undefined;

    const parsed = updateProfileSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      username: formData.get("username"),
      bio: formData.get("bio") || "",
      image: rawImage,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid profile data",
      };
    }

    const data = parsed.data;

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { username: true, image: true },
    });
    if (!currentUser) {
      return { success: false, error: "User not found" };
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingEmail && existingEmail.id !== session.user.id) {
      return { success: false, error: "Email is already taken" };
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existingUsername && existingUsername.id !== session.user.id) {
      return { success: false, error: "Username is already taken" };
    }

    const nextImage = hasImageField ? data.image || null : currentUser.image;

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
  } catch (err) {
    console.error("updateProfile error:", err);
    return { success: false, error: "Failed to update profile" };
  }
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export async function changePassword(
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "You must be signed in" };
    }

    const parsed = changePasswordSchema.safeParse({
      currentPassword: formData.get("currentPassword") ?? "",
      newPassword: formData.get("newPassword") ?? "",
      confirmPassword: formData.get("confirmPassword") ?? "",
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid password input",
      };
    }

    const data = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      return { success: false, error: "User not found" };
    }

    const isValid = await bcrypt.compare(
      data.currentPassword,
      user.passwordHash
    );
    if (!isValid) {
      return { success: false, error: "Current password is incorrect" };
    }

    const newHash = await bcrypt.hash(data.newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/my-list/settings");
    return { success: true };
  } catch (err) {
    console.error("changePassword error:", err);
    return { success: false, error: "Failed to change password" };
  }
}

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["ADMIN", "EDITOR", "READER"]).default("EDITOR"),
});

export async function createUser(formData: FormData): Promise<ActionResult> {
  try {
    try {
      await requireRole(["ADMIN"]);
    } catch {
      return { success: false, error: "Admin access required" };
    }

    const parsed = createUserSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      username: formData.get("username"),
      password: formData.get("password"),
      role: formData.get("role") || "EDITOR",
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid user details",
      };
    }

    const data = parsed.data;

    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingEmail) {
      return { success: false, error: "Email is already taken" };
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existingUsername) {
      return { success: false, error: "Username is already taken" };
    }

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
  } catch (err) {
    console.error("createUser error:", err);
    return { success: false, error: "Failed to create user" };
  }
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  try {
    let session;
    try {
      ({ session } = await requireRole(["ADMIN"]));
    } catch {
      return { success: false, error: "Admin access required" };
    }

    if (userId === session.user!.id) {
      return { success: false, error: "You cannot delete your own account" };
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: "User not found" };
    }

    const postCount = await prisma.post.count({ where: { authorId: userId } });
    if (postCount > 0) {
      return {
        success: false,
        error:
          "Cannot delete a user who has authored posts. Delete or reassign their posts first.",
      };
    }

    await prisma.user.delete({ where: { id: userId } });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (err) {
    console.error("deleteUser error:", err);
    return { success: false, error: "Failed to delete user" };
  }
}
