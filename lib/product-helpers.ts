import ProductModel, { slugify } from "@/models/product.model";

/**
 * Generates a slug from the title and appends -2, -3... until it no longer
 * collides with an existing product (ignoring `excludeId` when editing).
 */
export async function buildUniqueSlug(
  title: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(title);
  let candidate = base;
  let counter = 1;

  while (
    await ProductModel.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }

  return candidate;
}