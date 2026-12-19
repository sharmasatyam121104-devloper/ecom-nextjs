"use client";

import ProductsResponseInterface from "@/interfaces/productDataRes.interface";
import clientCatchError from "@/lib/client-catch-error";
import getPrice from "@/lib/priceCalculate";
import { formatINR } from "@/lib/format";
import {
  ArrowRightOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import { App, Button, Card } from "antd";
import axios from "axios";
import { getSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "swr";

interface ProductProps {
  data: ProductsResponseInterface;
}

const Product = ({ data }: ProductProps) => {
  const router = useRouter();
  const { message } = App.useApp();
  const [addingId, setAddingId] = useState<string | null>(null);

  const handleAddToCart = async (productId: string) => {
    try {
      setAddingId(productId);
      const session = await getSession();
      if (!session) {
        router.push("/login?callbackUrl=%2Fproducts");
        return;
      }
      if (session.user.role !== "user") {
        message.warning("Admins can't add products to a cart.");
        return;
      }
      await axios.post("/api/cart", { productId, quantity: 1 });
      message.success("Product added to your cart");
      mutate("/api/cart?count=true");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setAddingId(null);
    }
  };

  if (!data?.products?.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-lg font-semibold text-slate-700">No products found</p>
        <p className="mt-1 text-sm text-slate-500">
          Try a different search or check back later.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {data.products.map((item, index) => {
        const finalPrice = getPrice(item.price, item.discount || 0);
        const discount = item.discount ?? 0;
        const outOfStock = item.quantity <= 0;

        return (
          <Card
            key={item._id ?? index}
            hoverable
            className="group overflow-hidden rounded-2xl! border-slate-200! shadow-sm! transition hover:shadow-xl!"
            styles={{ body: { padding: 16 } }}
            cover={
              <Link
                href={`/product/${item.slug}`}
                className="relative block h-52 w-full overflow-hidden bg-slate-100"
              >
                <Image
                  src={item.image}
                  fill
                  alt={item.title}
                  className="object-cover transition duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  priority={index < 4}
                />

                {discount > 0 && (
                  <span className="absolute left-3 top-3 rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white shadow">
                    {discount}% OFF
                  </span>
                )}

                {outOfStock && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
                    <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-slate-900">
                      Out of stock
                    </span>
                  </div>
                )}
              </Link>
            }
          >
            <Link href={`/product/${item.slug}`}>
              <h3 className="line-clamp-1 font-semibold capitalize text-slate-900 transition group-hover:text-indigo-600">
                {item.title}
              </h3>
            </Link>

            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold text-indigo-600">
                {formatINR(finalPrice)}
              </span>
              {discount > 0 && (
                <span className="text-sm text-slate-400 line-through">
                  {formatINR(item.price)}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <Button
                type="primary"
                icon={<ShoppingCartOutlined />}
                onClick={() => handleAddToCart(item._id)}
                loading={addingId === item._id}
                disabled={outOfStock}
                className="flex-1"
              >
                Add to cart
              </Button>
              <Link href={`/product/${item.slug}`} aria-label={`View ${item.title}`}>
                <Button icon={<ArrowRightOutlined />} aria-label="View product" />
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default Product;