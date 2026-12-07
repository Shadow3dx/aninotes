import { NextResponse } from "next/server";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  getUploadedImage,
} from "@/lib/uploaded-images";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const image = await getUploadedImage(id);

  if (!image || !(image.mimeType in ALLOWED_IMAGE_MIME_TYPES)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return new Response(new Uint8Array(image.data), {
    status: 200,
    headers: {
      "Content-Type": image.mimeType,
      "Content-Length": String(image.data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
