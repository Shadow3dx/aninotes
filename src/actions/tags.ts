"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { tagSchema } from "@/lib/validations/tag";
import { slugify } from "@/lib/utils";

export async function createTag(formData: FormData) {
  await requireRole(["ADMIN", "EDITOR"]);

  const data = tagSchema.parse({ name: formData.get("name") });
  const slug = slugify(data.name);

  await prisma.tag.create({
    data: { name: data.name, slug },
  });

  revalidatePath("/admin/tags");
  return { success: true };
}

export async function deleteTag(id: string) {
  await requireRole(["ADMIN", "EDITOR"]);

  await prisma.tag.delete({ where: { id } });

  revalidatePath("/admin/tags");
  return { success: true };
}
