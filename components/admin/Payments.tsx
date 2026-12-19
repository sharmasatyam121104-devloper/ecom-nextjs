"use client";

import fetcher from "@/lib/fetcher";
import { formatINR } from "@/lib/format";
import { CreditCardOutlined } from "@ant-design/icons";
import { Avatar, Result, Skeleton, Table, Tag, Tooltip } from "antd";
import dayjs from "dayjs";
import useSWR from "swr";

export interface AdminPaymentsInterface {
  _id: string;
  amount: number;
  currency: "INR";
  fee?: number;
  tax?: number;
  method?: string;
  status: string;
  paymentId: string;
  vendor: string;
  orderId?: { userOrderId?: string } | null;
  userId?: { _id: string; fullname?: string; email?: string } | null;
  createdAt: string;
}

const STATUS_COLOR: Record<string, string> = {
  captured: "green",
  authorized: "blue",
  created: "default",
  failed: "red",
};

const Payments = () => {
  const { data, isLoading, error } = useSWR<AdminPaymentsInterface[]>(
    "/api/payment",
    fetcher
  );

  const columns = [
    {
      title: "Customer",
      key: "customer",
      render: (item: AdminPaymentsInterface) => {
        const name = item.userId?.fullname ?? "Unknown user";
        return (
          <div className="flex items-center gap-3">
            <Avatar size={34} className="bg-indigo-500! shrink-0 font-semibold">
              {name.charAt(0).toUpperCase()}
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {item.userId?.email ?? "—"}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      title: "Payment ID",
      key: "paymentId",
      render: (item: AdminPaymentsInterface) => (
        <Tooltip title={item.paymentId}>
          <span className="font-mono text-xs text-slate-600">
            {item.paymentId?.slice(0, 16)}…
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Order",
      key: "order",
      render: (item: AdminPaymentsInterface) => (
        <span className="font-mono text-xs font-semibold text-indigo-600">
          {item.orderId?.userOrderId
            ? `#${item.orderId.userOrderId.split("-").pop()}`
            : "—"}
        </span>
      ),
    },
    {
      title: "Amount",
      key: "amount",
      render: (item: AdminPaymentsInterface) => (
        <span className="font-semibold text-slate-900">
          {formatINR(item.amount)}
        </span>
      ),
    },
    {
      title: "Fee / Tax",
      key: "feeTax",
      render: (item: AdminPaymentsInterface) => (
        <span className="text-xs text-slate-500">
          {formatINR((item.fee ?? 0) / 100)} / {formatINR((item.tax ?? 0) / 100)}
        </span>
      ),
    },
    {
      title: "Method",
      key: "method",
      render: (item: AdminPaymentsInterface) => (
        <Tag className="capitalize">{item.method ?? item.vendor}</Tag>
      ),
    },
    {
      title: "Status",
      key: "status",
      render: (item: AdminPaymentsInterface) => (
        <Tag color={STATUS_COLOR[item.status] ?? "default"} className="capitalize">
          {item.status}
        </Tag>
      ),
    },
    {
      title: "Date",
      key: "date",
      render: (item: AdminPaymentsInterface) => (
        <div className="text-xs text-slate-500">
          <p>{dayjs(item.createdAt).format("DD MMM YYYY")}</p>
          <p className="text-[11px] text-slate-400">
            {dayjs(item.createdAt).format("hh:mm A")}
          </p>
        </div>
      ),
    },
  ];

  if (isLoading) return <Skeleton active paragraph={{ rows: 6 }} />;

  if (error) {
    return (
      <Result
        status="error"
        title="Failed to load payments"
        subTitle={error.message}
      />
    );
  }

  const captured = (data ?? []).filter((item) => item.status === "captured");
  const revenue = captured.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Payments
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Every Razorpay payment captured for your store.
          </p>
        </div>
        <div className="flex gap-2">
          <Tag color="geekblue" className="rounded-full! px-3! py-1!">
            {data?.length ?? 0} payments
          </Tag>
          <Tag color="green" className="rounded-full! px-3! py-1!">
            {formatINR(revenue)} collected
          </Tag>
        </div>
      </div>

      {data?.length ? (
        <Table
          columns={columns}
          dataSource={data}
          rowKey="_id"
          pagination={{ pageSize: 8, showSizeChanger: false }}
          scroll={{ x: 1000 }}
        />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <CreditCardOutlined className="text-4xl text-slate-300" />
          <p className="mt-3 font-medium text-slate-700">No payments yet</p>
          <p className="text-sm text-slate-500">
            Successful checkouts will show up here.
          </p>
        </div>
      )}
    </div>
  );
};

export default Payments;