const MAX_GIF_BYTES = 4_000_000;
const DIRECT_PASSTHROUGH_BYTES = 500_000;
const MAX_UPLOAD_BYTES = 4_000_000;
const TARGET_COMPRESSED_BYTES = 1_500_000;
const MAX_DIMENSION = 1600;

const PASSTHROUGH_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image file."));
    };

    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode compressed image."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^/.]+$/, "").trim() || "image";
  return `${base}.${ext}`;
}

async function prepareImageForUpload(file: File): Promise<File> {
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }

  if (file.type === "image/gif") {
    if (file.size > MAX_GIF_BYTES) {
      throw new Error("GIF is too large (max 4 MB). Please choose a smaller GIF.");
    }
    return file;
  }

  if (
    PASSTHROUGH_MIME_TYPES.has(file.type) &&
    file.size <= DIRECT_PASSTHROUGH_BYTES
  ) {
    return file;
  }

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error("Invalid image dimensions.");
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(srcWidth, srcHeight));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser canvas is unavailable for image compression.");
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let outputBlob: Blob | null = null;
  let outputType = "image/jpeg";
  let outputExt = "jpg";

  if (file.type === "image/png") {
    const pngBlob = await canvasToBlob(canvas, "image/png");
    if (pngBlob.size <= TARGET_COMPRESSED_BYTES) {
      outputBlob = pngBlob;
      outputType = "image/png";
      outputExt = "png";
    }
  }

  if (!outputBlob) {
    let jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.82);
    if (jpegBlob.size > TARGET_COMPRESSED_BYTES) {
      jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.68);
    }
    outputBlob = jpegBlob;
    outputType = "image/jpeg";
    outputExt = "jpg";
  }

  if (outputBlob.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is still too large after compression (max 4 MB).");
  }

  return new File([outputBlob], replaceExtension(file.name, outputExt), {
    type: outputType,
  });
}

export function altFromFilename(filename: string): string {
  const cleaned = filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return cleaned || "image";
}

export async function uploadPostImage(
  file: File
): Promise<{ url: string; provider: string }> {
  const prepared = await prepareImageForUpload(file);

  const formData = new FormData();
  formData.append("file", prepared);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await res.json().catch(() => null)) as {
    url?: string;
    provider?: string;
    error?: string;
  } | null;

  if (!res.ok || !data?.url) {
    throw new Error(data?.error || "Failed to upload image");
  }

  return {
    url: data.url,
    provider: data.provider ?? "unknown",
  };
}
