import { createClient } from "./supabase/client";

export type UploadErrorCode = "notImage" | "tooLarge" | "uploadFailed";

export class UploadError extends Error {
  code: UploadErrorCode;

  constructor(code: UploadErrorCode) {
    super(code);
    this.name = "UploadError";
    this.code = code;
  }
}

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new UploadError("notImage"));
    image.src = src;
  });
}

async function compressImage(
  file: File,
  options: { maxSize: number; mime: "image/jpeg" | "image/png"; quality: number },
): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new UploadError("notImage");
  if (file.size > MAX_SOURCE_BYTES) throw new UploadError("tooLarge");

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new UploadError("notImage");

    const scale = Math.min(1, options.maxSize / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new UploadError("uploadFailed");

    if (options.mime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, targetWidth, targetHeight);
    }
    context.drawImage(image, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, options.mime, options.quality);
    });
    if (!blob) throw new UploadError("uploadFailed");
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function randomName(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function uploadProductPhoto(file: File, userId: string): Promise<string> {
  const blob = await compressImage(file, { maxSize: 1400, mime: "image/jpeg", quality: 0.82 });
  const supabase = createClient();
  const path = `${userId}/${randomName()}.jpg`;
  const { error } = await supabase.storage.from("product-images").upload(path, blob, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    console.error("[DokanAI][upload] Product photo upload failed", error.message);
    throw new UploadError("uploadFailed");
  }
  return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

export async function uploadStoreLogo(file: File, userId: string): Promise<string> {
  const usePng = file.type === "image/png";
  const mime = usePng ? "image/png" : "image/jpeg";
  const blob = await compressImage(file, { maxSize: 512, mime, quality: 0.9 });
  const extension = usePng ? "png" : "jpg";
  const supabase = createClient();
  const path = `${userId}/logo-${randomName()}.${extension}`;
  const { error } = await supabase.storage.from("store-logos").upload(path, blob, {
    contentType: mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    console.error("[DokanAI][upload] Store logo upload failed", error.message);
    throw new UploadError("uploadFailed");
  }
  return supabase.storage.from("store-logos").getPublicUrl(path).data.publicUrl;
}
