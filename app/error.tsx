"use client";

import { HomeOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Result } from "antd";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <Result
          status="500"
          title="Something went wrong"
          subTitle={
            error.message ||
            "An unexpected error occurred. Please try again in a moment."
          }
          extra={[
            <Button
              key="retry"
              type="primary"
              size="large"
              icon={<ReloadOutlined />}
              onClick={reset}
            >
              Try again
            </Button>,
            <Link key="home" href="/">
              <Button size="large" icon={<HomeOutlined />}>
                Back to store
              </Button>
            </Link>,
          ]}
        />
      </div>
    </div>
  );
}