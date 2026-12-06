/** Limits for pet photos. Bytes are the decoded image, not the base64 text. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_PHOTO_DIMENSION = 1600;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,/;

export function isAllowedPhotoType(type: string) {
  return (PHOTO_TYPES as readonly string[]).includes(type.toLowerCase());
}

/** Size of the decoded image a base64 data URL carries. */
export function dataUrlBytes(dataUrl: string) {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) return 0;
  const base64 = dataUrl.slice(comma + 1).replace(/\s/g, "");
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/** Returns an error message, or null when the data URL is acceptable. */
export function photoDataUrlError(dataUrl: string) {
  if (!dataUrl) return "Add a photo of the pet.";
  if (!DATA_URL.test(dataUrl)) return "Use a JPEG, PNG or WebP photo.";
  if (dataUrlBytes(dataUrl) > MAX_PHOTO_BYTES) {
    return "That photo is too large. Use one under 2 MB.";
  }
  return null;
}

/**
 * Reads a picked file and, when it is bigger than we want to store, shrinks it
 * on a canvas before handing back a data URL. Runs in the browser only.
 */
export async function preparePhoto(file: File): Promise<{ dataUrl?: string; error?: string }> {
  if (!isAllowedPhotoType(file.type)) {
    return { error: "Use a JPEG, PNG or WebP photo." };
  }
  if (file.size > 20 * 1024 * 1024) {
    return { error: "That file is over 20 MB. Pick a smaller photo." };
  }

  const original = await readAsDataUrl(file);
  if (file.size <= MAX_PHOTO_BYTES) {
    const error = photoDataUrlError(original);
    return error ? { error } : { dataUrl: original };
  }

  try {
    const shrunk = await shrink(original);
    const error = photoDataUrlError(shrunk);
    if (error) return { error };
    return { dataUrl: shrunk };
  } catch {
    return { error: "That photo could not be processed. Try a different one." };
  }
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function shrink(dataUrl: string) {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = reject;
    element.src = dataUrl;
  });

  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  let quality = 0.85;
  let output = canvas.toDataURL("image/jpeg", quality);
  while (dataUrlBytes(output) > MAX_PHOTO_BYTES && quality > 0.4) {
    quality -= 0.15;
    output = canvas.toDataURL("image/jpeg", quality);
  }
  return output;
}
