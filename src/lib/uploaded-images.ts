import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

let tableInitPromise: Promise<void> | null = null;

async function ensureUploadedImagesTable(): Promise<void> {
  if (!tableInitPromise) {
    tableInitPromise = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS uploaded_images (
          id TEXT PRIMARY KEY,
          mime_type TEXT NOT NULL,
          data BYTEA NOT NULL,
          created_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() => undefined)
      .catch((err) => {
        tableInitPromise = null;
        throw err;
      });
  }
  await tableInitPromise;
}

export async function saveUploadedImage(
  bytes: Buffer,
  mimeType: string,
  createdBy: string | null
): Promise<string> {
  await ensureUploadedImagesTable();

  const id = crypto.randomBytes(12).toString("base64url");
  await prisma.$executeRaw`
    INSERT INTO uploaded_images (id, mime_type, data, created_by)
    VALUES (${id}, ${mimeType}, ${bytes}, ${createdBy})
  `;

  return id;
}

export async function getUploadedImage(
  id: string
): Promise<{ mimeType: string; data: Uint8Array } | null> {
  if (!ID_PATTERN.test(id)) {
    return null;
  }

  try {
    const rows = await prisma.$queryRaw<
      Array<{ mime_type: string; data: Uint8Array }>
    >`
      SELECT mime_type, data
      FROM uploaded_images
      WHERE id = ${id}
      LIMIT 1
    `;

    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      mimeType: row.mime_type,
      data: new Uint8Array(row.data),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("42P01") || message.includes("uploaded_images")) {
      return null;
    }
    throw err;
  }
}
