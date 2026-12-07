"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { categorySchema } from "@/lib/validations/tag";
import { slugify } from "@/lib/utils";

export async function createCategory(formData: FormData) {
  await requireRole(["ADMIN", "EDITOR"]);

  const data = categorySchema.parse({ name: formData.get("name") });
  const slug = slugify(data.name);

  await prisma.category.create({
    data: { name: data.name, slug },
  });

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function deleteCategory(id: string) {
  await requireRole(["ADMIN", "EDITOR"]);

  await prisma.category.delete({ where: { id } });

  revalidatePath("/admin/categories");
  return { success: true };
}
