import mongoose from "mongoose";

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id: string | undefined | null): boolean {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
];

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "Image must be a PNG, JPG, WEBP, AVIF or GIF file";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be smaller than 2MB";
  }
  return null;
}