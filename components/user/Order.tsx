"use client";

import fetcher from "@/lib/fetcher";
import { formatINR } from "@/lib/format";
import getPrice from "@/lib/priceCalculate";
import { normalizeOrderItems } from "@/lib/order-items";
import { InboxOutlined, ShopOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Result, Skeleton, Tag } from "antd";
import dayjs from "dayjs";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";

interface OrderApiItem {
  productId: string;
  title: string;
  image?: string;
  price: number;
  discount?: number;
  quantity: number;
}

export interface UserOrderInterface {
  _id: string;
  userOrderId: string;
  status: string;
  paymentStatus?: string;
  grossTotal?: number;
  createdAt: string;
  items?: OrderApiItem[];
  productIds?: (string | { _id?: string; title?: string; image?: string })[];
  prices?: number[];
  discounts?: number[];
  quantity?: number[];
}

const STATUS: Record<string, { label: string; color: string }> = {
  processing: { label: "Processing", color: "orange" },
  dispatched: { label: "Dispatched", color: "blue" },
  delivered: { label: "Delivered", color: "green" },
  returned: { label: "Returned", color: "red" },
  cancelled: { label: "Cancelled", color: "volcano" },
};

const OrdersPage = () => {
  // Poll briefly after redirect so the webhook confirmation shows up fast.
  const { data, isLoading, error } = useSWR<UserOrderInterface[]>(
    "/api/order",
    fetcher,
    { refreshInterval: 5000 }
  );

  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  if (error) {
    return (
      <Result
        status="error"
        title="Could not load your orders"
        subTitle={error.message}
      />
    );
  }

  if (!data?.length) {
    return (
      <Empty
        image={<InboxOutlined className="text-6xl text-slate-300" />}
        description="You haven't placed any orders yet"
      >
        <Link href="/products">
          <Button type="primary" icon={<ShopOutlined />}>
            Start shopping
          </Button>
        </Link>
      </Empty>
    );
  }

  return (
    <div className="space-y-5">
      {data.map((order) => {
        const items = normalizeOrderItems(order);
        const mrp = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const payable =
          order.grossTotal ??
          items.reduce(
            (sum, i) => sum + getPrice(i.price, i.discount) * i.quantity,
            0
          );
        const saved = Math.max(0, mrp - payable);
        const status = STATUS[order.status] ?? {
          label: order.status || "Unknown",
          color: "default",
        };

        return (
          <Card key={order._id} className="rounded-2xl! border-slate-200!">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">
                  Order #{order.userOrderId?.slice(-6).toUpperCase()}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Placed on{" "}
                  {dayjs(order.createdAt).format("DD MMM YYYY, hh:mm A")}
                </p>
              </div>
              <Tag color={status.color} className="rounded-full! px-3!">
                {status.label}
              </Tag>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {items.map((item, index) => (
                <div
                  key={`${item.productId}-${index}`}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <ShopOutlined />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Qty {item.quantity} · {formatINR(item.price)}
                      {item.discount ? ` · ${item.discount}% off` : ""}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-slate-900">
                    {formatINR(getPrice(item.price, item.discount) * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-end gap-x-6 gap-y-1 border-t border-slate-100 pt-3 text-sm">
              <span className="text-slate-500">
                MRP {formatINR(mrp)}
              </span>
              {saved > 0 && (
                <span className="font-medium text-emerald-600">
                  Saved {formatINR(saved)}
                </span>
              )}
              <span className="font-semibold text-slate-900">
                Paid{" "}
                <span className="text-base text-indigo-600">
                  {formatINR(payable)}
                </span>
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default OrdersPage;