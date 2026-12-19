"use client";

import { CartInterface } from "@/interfaces/cartData.interface";
import clientCatchError from "@/lib/client-catch-error";
import fetcher from "@/lib/fetcher";
import { formatINR } from "@/lib/format";
import getPrice from "@/lib/priceCalculate";
import {
  DeleteOutlined,
  MinusOutlined,
  PlusOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  Divider,
  Empty,
  Result,
  Skeleton,
  Tag,
} from "antd";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import Pay from "../shared/pay";

type RowAction = "inc" | "dec" | "remove";

const Carts = () => {
  const { message } = App.useApp();
  const { data, error, isLoading } = useSWR<CartInterface[]>(
    "/api/cart",
    fetcher
  );
  const [busy, setBusy] = useState<{ id: string; action: RowAction } | null>(
    null
  );

  const refresh = () => {
    mutate("/api/cart");
    mutate("/api/cart?count=true");
  };

  const updateQuantity = async (
    productId: string,
    action: "inc" | "dec"
  ) => {
    try {
      setBusy({ id: productId, action });
      await axios.put(`/api/cart/${productId}`, {
        quantity: action === "inc" ? 1 : -1,
      });
      refresh();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setBusy(null);
    }
  };

  const removeItem = async (productId: string) => {
    try {
      setBusy({ id: productId, action: "remove" });
      await axios.delete(`/api/cart/${productId}`);
      message.success("Removed from cart");
      refresh();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setBusy(null);
    }
  };

  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 6 }} />;
  }

  if (error) {
    return (
      <Result
        status="error"
        title="Could not load your cart"
        subTitle={error.message}
      />
    );
  }

  if (!data?.length) {
    return (
      <Empty description="Your cart is empty">
        <Link href="/products">
          <Button type="primary" icon={<ShoppingCartOutlined />}>
            Browse products
          </Button>
        </Link>
      </Empty>
    );
  }

  const totalOriginal = data.reduce(
    (sum, item) => sum + item.productId.price * item.qauantity,
    0
  );
  const totalPayable = data.reduce(
    (sum, item) =>
      sum +
      getPrice(item.productId.price, item.productId.discount || 0) *
        item.qauantity,
    0
  );
  const totalSaved = totalOriginal - totalPayable;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
      {/* Items */}
      <div className="space-y-4">
        {data.map((item) => {
          const product = item.productId;
          const finalPrice = getPrice(product.price, product.discount || 0);
          const outOfStock = product.quantity <= 0;
          const atMax = item.qauantity >= product.quantity;

          return (
            <Card key={item._id} className="rounded-2xl! border-slate-200!">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Link
                  href={product.slug ? `/product/${product.slug}` : "/products"}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-28"
                >
                  <Image
                    src={product.image}
                    alt={product.title}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    href={product.slug ? `/product/${product.slug}` : "/products"}
                    className="line-clamp-1 text-base font-semibold capitalize text-slate-900 hover:text-indigo-600"
                  >
                    {product.title}
                  </Link>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">
                    {product.description}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-indigo-600">
                      {formatINR(finalPrice)}
                    </span>
                    {product.discount ? (
                      <>
                        <span className="text-sm text-slate-400 line-through">
                          {formatINR(product.price)}
                        </span>
                        <Tag color="green" className="rounded-full!">
                          {product.discount}% off
                        </Tag>
                      </>
                    ) : null}
                    {outOfStock && (
                      <Tag color="red" className="rounded-full!">
                        Out of stock — remove to checkout
                      </Tag>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="flex items-center rounded-full border border-slate-300 bg-white">
                    <Button
                      type="text"
                      shape="circle"
                      icon={<MinusOutlined />}
                      aria-label="Decrease quantity"
                      loading={busy?.id === product._id && busy.action === "dec"}
                      disabled={item.qauantity <= 1 || outOfStock}
                      onClick={() => updateQuantity(product._id, "dec")}
                    />
                    <span className="w-8 text-center font-semibold">
                      {item.qauantity}
                    </span>
                    <Button
                      type="text"
                      shape="circle"
                      icon={<PlusOutlined />}
                      aria-label="Increase quantity"
                      loading={busy?.id === product._id && busy.action === "inc"}
                      disabled={atMax || outOfStock}
                      onClick={() => updateQuantity(product._id, "inc")}
                    />
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-400">Item total</p>
                    <p className="font-semibold text-slate-900">
                      {formatINR(finalPrice * item.qauantity)}
                    </p>
                  </div>
                </div>

                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label="Remove from cart"
                  loading={busy?.id === product._id && busy.action === "remove"}
                  onClick={() => removeItem(product._id)}
                  className="self-start sm:self-center"
                />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Summary */}
      <Card className="rounded-2xl! border-slate-200! lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review your items before checkout.
        </p>

        <div className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Total price</span>
            <span>{formatINR(totalOriginal)}</span>
          </div>
          <div className="flex justify-between text-emerald-600">
            <span>Discount</span>
            <span>- {formatINR(totalSaved)}</span>
          </div>

          <Divider className="my-3! border-slate-200!" />

          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900">Grand total</span>
            <span className="text-xl font-extrabold text-indigo-600">
              {formatINR(totalPayable)}
            </span>
          </div>
        </div>

        {totalSaved > 0 && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            You save {formatINR(totalSaved)} on this order
          </p>
        )}

        <div className="mt-5">
          <Pay amount={totalPayable} />
        </div>

        <p className="mt-3 text-center text-xs text-slate-400">
          Secure payment via Razorpay
        </p>
      </Card>
    </div>
  );
};

export default Carts;