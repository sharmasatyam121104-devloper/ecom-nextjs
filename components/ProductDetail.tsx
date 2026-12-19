"use client";

import clientCatchError from "@/lib/client-catch-error";
import { formatINR } from "@/lib/format";
import getPrice from "@/lib/priceCalculate";
import {
  MinusOutlined,
  PlusOutlined,
  ShoppingCartOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { App, Button, Tag } from "antd";
import axios from "axios";
import { getSession } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "swr";

export interface DetailProduct {
  _id: string;
  title: string;
  description: string;
  price: number;
  discount: number;
  image: string;
  quantity: number;
  slug: string;
}

const ProductDetail = ({ product }: { product: DetailProduct }) => {
  const router = useRouter();
  const { message } = App.useApp();
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);

  const outOfStock = product.quantity <= 0;
  const finalPrice = getPrice(product.price, product.discount || 0);

  const addToCart = async (mode: "cart" | "buy") => {
    try {
      setBusy(mode);

      const session = await getSession();
      if (!session?.user) {
        router.push(
          `/login?callbackUrl=${encodeURIComponent(`/product/${product.slug}`)}`
        );
        return;
      }
      if (session.user.role !== "user") {
        message.warning("Admins can't buy products. Please log in as a customer.");
        return;
      }

      await axios.post("/api/cart", {
        productId: product._id,
        quantity,
      });

      mutate("/api/cart?count=true");

      if (mode === "buy") {
        router.push("/user/carts");
        return;
      }

      message.success("Added to cart");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
      {/* Image */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <Image
          src={product.image}
          alt={product.title}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
          priority
        />
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40">
            <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-slate-900">
              Out of stock
            </span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold capitalize tracking-tight text-slate-900">
          {product.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-3xl font-extrabold text-indigo-600">
            {formatINR(finalPrice)}
          </span>
          {product.discount > 0 && (
            <>
              <span className="text-lg text-slate-400 line-through">
                {formatINR(product.price)}
              </span>
              <Tag color="green" className="rounded-full font-semibold">
                {product.discount}% OFF
              </Tag>
            </>
          )}
        </div>

        <p className="mt-4 leading-relaxed text-slate-600">
          {product.description}
        </p>

        <div className="mt-5">
          {outOfStock ? (
            <Tag color="red" className="rounded-full px-3 py-1 text-sm font-semibold">
              Out of stock
            </Tag>
          ) : (
            <Tag color="blue" className="rounded-full px-3 py-1 text-sm font-semibold">
              In stock · {product.quantity} available
            </Tag>
          )}
        </div>

        {/* Quantity */}
        <div className="mt-6 flex items-center gap-3">
          <span className="text-sm font-medium text-slate-600">Quantity</span>
          <div className="flex items-center rounded-full border border-slate-300 bg-white">
            <Button
              type="text"
              shape="circle"
              icon={<MinusOutlined />}
              aria-label="Decrease quantity"
              disabled={quantity <= 1 || outOfStock}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            />
            <span className="w-10 text-center font-semibold">{quantity}</span>
            <Button
              type="text"
              shape="circle"
              icon={<PlusOutlined />}
              aria-label="Increase quantity"
              disabled={quantity >= product.quantity || outOfStock}
              onClick={() =>
                setQuantity((q) => Math.min(product.quantity, q + 1))
              }
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            size="large"
            type="primary"
            icon={<ShoppingCartOutlined />}
            disabled={outOfStock}
            loading={busy === "cart"}
            onClick={() => addToCart("cart")}
            className="sm:flex-1"
          >
            Add to cart
          </Button>
          <Button
            size="large"
            danger
            type="primary"
            icon={<ThunderboltOutlined />}
            disabled={outOfStock}
            loading={busy === "buy"}
            onClick={() => addToCart("buy")}
            className="sm:flex-1"
          >
            Buy now
          </Button>
        </div>

        <div className="mt-6 rounded-xl bg-slate-100 p-4 text-sm leading-relaxed text-slate-600">
          <p>✓ Secure payment via Razorpay — UPI, cards and netbanking</p>
          <p className="mt-1">✓ Save your delivery address once in Settings</p>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;