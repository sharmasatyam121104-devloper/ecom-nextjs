"use client";

import { HomeOutlined, LoginOutlined } from "@ant-design/icons";
import { Button, Result } from "antd";
import { useRouter } from "next/navigation";

const AuthFailed = () => {
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <Result
          status="403"
          title="Authentication failed"
          subTitle="Your session has expired, or your account doesn't have access to this page. Please log in again."
          extra={[
            <Button
              key="login"
              type="primary"
              size="large"
              icon={<LoginOutlined />}
              onClick={() => router.push("/login")}
            >
              Go to login
            </Button>,
            <Button
              key="home"
              size="large"
              icon={<HomeOutlined />}
              onClick={() => router.push("/")}
            >
              Back to store
            </Button>,
          ]}
        />
      </div>
    </div>
  );
};

export default AuthFailed;