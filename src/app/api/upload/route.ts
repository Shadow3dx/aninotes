import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth-helpers";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  saveUploadedImage,
} from "@/lib/uploaded-images";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_UPLOAD_BYTES = 4_200_000;

async function uploadToImgur(
  bytes: ArrayBuffer,
  mimeType: string,
  filename: string,
  clientId: string
): Promise<string> {
  const body = new FormData();
  body.append("image", new Blob([bytes], { type: mimeType }), filename);
  body.append("type", "file");

  const res = await fetch("https://api.imgur.com/3/image", {
    method: "POST",
    headers: {
      Authorization: `Client-ID ${clientId}`,
    },
    body,
    signal: AbortSignal.timeout(10_000),
  });

  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: { link?: string };
  } | null;

  if (!res.ok || !json?.success || typeof json?.data?.link !== "string") {
    throw new Error(`Imgur upload failed with status ${res.status}`);
  }

  const normalized = json.data.link.replace(/^http:\/\//i, "https://");
  const parsed = new URL(normalized);
  if (parsed.hostname !== "i.imgur.com") {
    throw new Error("Unexpected Imgur image host");
  }

  return normalized;
}

function getPublicOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    const forwardedProto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      "https";
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = request.headers.get("host")?.trim();
  if (host) {
    const isLocal =
      host.startsWith("localhost") || host.startsWith("127.0.0.1");
    return `${isLocal ? "http" : "https"}://${host}`;
  }

  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let sessionUserId: string | null = null;
  try {
    const { session } = await requireRole(["ADMIN", "EDITOR"]);
    sessionUserId = session.user.id ?? null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unauthorized";
    const status = msg === "Forbidden" ? 403 : 401;
    return NextResponse.json({ error: msg }, { status });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No image file provided." },
      { status: 400 }
    );
  }

  const ext = ALLOWED_IMAGE_MIME_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported image format. Use JPG, PNG, WebP, or GIF." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        error:
          file.size <= 0
            ? "Image file is empty."
            : "Image file is too large (max 4.2 MB).",
      },
      { status: 400 }
    );
  }

  const bytes = await file.arrayBuffer();
  const filename = `upload.${ext}`;
  const imgurClientId = process.env.IMGUR_CLIENT_ID?.trim();

  if (imgurClientId) {
    try {
      const url = await uploadToImgur(bytes, file.type, filename, imgurClientId);
      return NextResponse.json({ url, provider: "imgur" });
    } catch (err) {
      console.warn("Imgur upload failed, falling back to built-in storage:", err);
    }
  }

  try {
    const id = await saveUploadedImage(
      Buffer.from(bytes),
      file.type,
      sessionUserId
    );
    const url = `${getPublicOrigin(request)}/api/images/${id}`;
    return NextResponse.json({ url, provider: "aninotes" });
  } catch (err) {
    console.error("Built-in image upload failed:", err);
    return NextResponse.json(
      { error: "Image upload failed. Please try again or paste an image URL." },
      { status: 500 }
    );
  }
}
