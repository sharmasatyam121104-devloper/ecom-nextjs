"use client";

import clientCatchError from "@/lib/client-catch-error";
import fetcher from "@/lib/fetcher";
import { formatINR } from "@/lib/format";
import { normalizeOrderItems } from "@/lib/order-items";
import getPrice from "@/lib/priceCalculate";
import { InboxOutlined, ShopOutlined } from "@ant-design/icons";
import {
  App,
  Avatar,
  Result,
  Select,
  Skeleton,
  Table,
  Tag,
  Tooltip,
} from "antd";
import axios from "axios";
import dayjs from "dayjs";
import useSWR, { mutate } from "swr";

type LegacyRef = string | { _id?: string; title?: string; image?: string };

export interface AdminOrdersInterface {
  _id: string;
  userOrderId: string;
  status: string;
  paymentStatus?: string;
  grossTotal?: number;
  createdAt: string;
  items?: {
    productId: string;
    title: string;
    image?: string;
    price: number;
    discount?: number;
    quantity: number;
  }[];
  productIds?: LegacyRef[];
  prices?: number[];
  discounts?: number[];
  quantity?: number[];
  userId?: {
    _id: string;
    fullname?: string;
    email?: string;
    address?: {
      mobile?: string;
      street?: string;
      area?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
  };
}

const STATUS_OPTIONS = [
  { value: "processing", label: "Processing" },
  { value: "dispatched", label: "Dispatched" },
  { value: "delivered", label: "Delivered" },
  { value: "returned", label: "Returned" },
  { value: "cancelled", label: "Cancelled" },
];

const Orders = () => {
  const { message } = App.useApp();
  const { data, isLoading, error } = useSWR<AdminOrdersInterface[]>(
    "/api/order",
    fetcher
  );

  const handleStatusChange = async (status: string, id: string) => {
    try {
      await axios.put(`/api/order/${id}`, { status });
      mutate("/api/order");
      message.success(`Order marked as ${status}`);
    } catch (error) {
      clientCatchError(error);
    }
  };

  const columns = [
    {
      title: "Order",
      key: "order",
      render: (order: AdminOrdersInterface) => (
        <div>
          <p className="font-mono text-xs font-semibold text-indigo-600">
            #{order.userOrderId?.slice(-6).toUpperCase()}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {dayjs(order.createdAt).format("DD MMM YYYY, hh:mm A")}
          </p>
        </div>
      ),
    },
    {
      title: "Customer",
      key: "customer",
      render: (order: AdminOrdersInterface) => {
        const name = order.userId?.fullname ?? "Deleted user";
        const email = order.userId?.email ?? "—";
        return (
          <div className="flex items-center gap-3">
            <Avatar size={36} className="bg-indigo-500! shrink-0 font-semibold">
              {name.charAt(0).toUpperCase()}
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium capitalize text-slate-900">
                {name}
              </p>
              <p className="truncate text-xs text-slate-500">{email}</p>
            </div>
          </div>
        );
      },
    },
    {
      title: "Items",
      key: "items",
      render: (order: AdminOrdersInterface) => {
        const items = normalizeOrderItems(order);
        return (
          <div className="flex flex-col gap-1.5">
            {items.slice(0, 3).map((item, index) => (
              <div
                key={`${item.productId}-${index}`}
                className="flex items-center gap-2 text-xs"
              >
                <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded bg-slate-100">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <ShopOutlined />
                    </div>
                  )}
                </div>
                <span className="max-w-36 truncate">{item.title}</span>
                <Tag className="m-0! text-[10px]!">×{item.quantity}</Tag>
              </div>
            ))}
            {items.length > 3 && (
              <span className="text-[11px] text-slate-400">
                +{items.length - 3} more
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Amount",
      key: "amount",
      render: (order: AdminOrdersInterface) => {
        const items = normalizeOrderItems(order);
        const total =
          order.grossTotal ??
          items.reduce(
            (sum, item) =>
              sum + getPrice(item.price, item.discount) * item.quantity,
            0
          );
        return (
          <div>
            <p className="font-semibold text-slate-900">{formatINR(total)}</p>
            <Tag
              color={order.paymentStatus === "paid" ? "green" : "default"}
              className="mt-1! rounded-full! text-[10px]!"
            >
              {order.paymentStatus ?? "paid"}
            </Tag>
          </div>
        );
      },
    },
    {
      title: "Address",
      key: "address",
      render: (order: AdminOrdersInterface) => {
        const addr = order.userId?.address;
        const full = addr
          ? `${addr.street}, ${addr.area}, ${addr.city}, ${addr.state} — ${addr.pincode}`
          : "Address not provided";
        return (
          <Tooltip title={full}>
            <div className="max-w-52 text-xs text-slate-500">
              <p className="line-clamp-2">{full}</p>
              {addr?.mobile && (
                <p className="mt-0.5 font-medium text-slate-700">{addr.mobile}</p>
              )}
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: "Status",
      key: "status",
      render: (order: AdminOrdersInterface) => (
        <Select
          size="small"
          value={order.status}
          style={{ width: 128 }}
          options={STATUS_OPTIONS}
          onChange={(value) => handleStatusChange(value, order._id)}
        />
      ),
    },
  ];

  if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;

  if (error) {
    return (
      <Result
        status="error"
        title="Failed to load orders"
        subTitle={error.message}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Manage orders
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Update fulfilment status and review payments.
          </p>
        </div>
        <Tag color="geekblue" className="rounded-full! px-3! py-1! text-sm!">
          {data?.length ?? 0} orders
        </Tag>
      </div>

      {data?.length ? (
        <Table
          columns={columns}
          dataSource={data}
          rowKey="_id"
          pagination={{ pageSize: 8, showSizeChanger: false }}
          scroll={{ x: 1100 }}
        />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <InboxOutlined className="text-4xl text-slate-300" />
          <p className="mt-3 font-medium text-slate-700">No orders yet</p>
          <p className="text-sm text-slate-500">
            Orders will appear here after customers complete checkout.
          </p>
        </div>
      )}
    </div>
  );
};

export default Orders;