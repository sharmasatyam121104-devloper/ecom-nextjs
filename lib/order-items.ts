export interface NormalizedOrderItem {
  productId: string;
  title: string;
  image?: string;
  price: number;
  discount: number;
  quantity: number;
}

interface OrderItemLike {
  productId: string;
  title?: string;
  image?: string;
  price: number;
  discount?: number;
  quantity: number;
}

interface LegacyProductRef {
  _id?: string;
  title?: string;
  image?: string;
}

export interface OrderLike {
  items?: OrderItemLike[];
  productIds?: Array<string | LegacyProductRef>;
  prices?: number[];
  discounts?: number[];
  quantity?: number[];
}

/**
 * Orders created after the v2 schema store an `items` snapshot.
 * Older orders used parallel arrays — normalize both shapes for rendering.
 */
export function normalizeOrderItems(order: OrderLike): NormalizedOrderItem[] {
  if (Array.isArray(order?.items) && order.items.length > 0) {
    return order.items.map((item) => ({
      productId: String(item.productId ?? ""),
      title: item.title ?? "Product",
      image: item.image,
      price: item.price ?? 0,
      discount: item.discount ?? 0,
      quantity: item.quantity ?? 0,
    }));
  }

  const productRefs = order?.productIds ?? [];

  return productRefs.map((ref, index) => ({
    productId: typeof ref === "string" ? ref : ref?._id ?? "",
    title: typeof ref === "string" ? "Product" : ref?.title ?? "Product removed",
    image: typeof ref === "string" ? "" : ref?.image ?? "",
    price: order?.prices?.[index] ?? 0,
    discount: order?.discounts?.[index] ?? 0,
    quantity: order?.quantity?.[index] ?? 0,
  }));
}