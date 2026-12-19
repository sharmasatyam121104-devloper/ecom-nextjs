"use client";

import clientCatchError from "@/lib/client-catch-error";
import {
  GoogleOutlined,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  TruckOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { App, Button, Divider, Form, Input } from "antd";
import { getSession, signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "./shared/Logo";

interface LoginValues {
  email: string;
  password: string;
}

const isSafeCallback = (value: string | null): value is string =>
  !!value && value.startsWith("/") && !value.startsWith("//");

const Login = () => {
  const router = useRouter();
  const { message } = App.useApp();
  const [loading, setLoading] = useState<"credentials" | "google" | null>(null);

  const callbackUrl =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("callbackUrl")
      : null;

  const login = async (values: LoginValues) => {
    try {
      setLoading("credentials");
      const result = await signIn("credentials", {
        ...values,
        redirect: false,
      });

      if (!result || result.error) {
        message.error("Invalid email or password");
        return;
      }

      const session = await getSession();
      if (!session?.user) {
        message.error("Could not start your session. Please try again.");
        return;
      }

      if (isSafeCallback(callbackUrl)) {
        router.replace(callbackUrl);
        return;
      }

      router.replace(session.user.role === "admin" ? "/admin/orders" : "/");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setLoading(null);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setLoading("google");
      await signIn("google", {
        callbackUrl: isSafeCallback(callbackUrl) ? callbackUrl : "/",
      });
    } catch (error) {
      clientCatchError(error);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Brand panel */}
      <aside className="relative hidden w-1/2 max-w-xl flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-12 lg:flex">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <Link href="/" className="relative text-xl font-black tracking-tight text-white">
          Ecom Shops
        </Link>

        <div className="relative">
          <h2 className="text-4xl font-black leading-tight tracking-tight text-white">
            Shop smarter.
            <br />
            Pay safer.
          </h2>
          <p className="mt-4 max-w-sm text-indigo-100">
            Everything you need for a smooth shopping experience — from cart to
            doorstep.
          </p>

          <ul className="mt-10 space-y-4 text-sm text-indigo-100">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <WalletOutlined />
              </span>
              Secure Razorpay checkout — UPI, cards and netbanking
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <TruckOutlined />
              </span>
              Live order tracking from checkout to delivery
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <SafetyCertificateOutlined />
              </span>
              Save your delivery address once, reuse it forever
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-indigo-200">
          © {new Date().getFullYear()} Ecom Shops
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Log in to continue shopping.
          </p>

          <Form
            layout="vertical"
            onFinish={login}
            requiredMark={false}
            className="mt-8"
            size="large"
          >
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Please enter a valid email" },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="you@example.com" />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[{ required: true, message: "Please enter your password" }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Your password"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading === "credentials"}
              disabled={loading !== null}
              className="mt-2"
            >
              Login
            </Button>

            <Divider plain className="text-xs! text-slate-400!">
              OR
            </Divider>

            <Button
              size="large"
              block
              icon={<GoogleOutlined />}
              loading={loading === "google"}
              disabled={loading !== null}
              onClick={loginWithGoogle}
            >
              Continue with Google
            </Button>
          </Form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Sign up
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;