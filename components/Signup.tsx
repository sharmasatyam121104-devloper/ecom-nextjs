"use client";

import clientCatchError from "@/lib/client-catch-error";
import {
  GiftOutlined,
  LockOutlined,
  MailOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { App, Button, Form, Input } from "antd";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "./shared/Logo";

interface SignupValues {
  fullname: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const Signup = () => {
  const { message } = App.useApp();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async ({
    fullname,
    email,
    password,
  }: SignupValues) => {
    try {
      setIsLoading(true);
      await axios.post("/api/user/signup", { fullname, email, password });
      message.success("Account created — please log in.");
      router.push("/login");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Brand panel */}
      <aside className="relative hidden w-1/2 max-w-xl flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-12 lg:flex">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <Link
          href="/"
          className="relative text-xl font-black tracking-tight text-white"
        >
          Ecom Shops
        </Link>

        <div className="relative">
          <h2 className="text-4xl font-black leading-tight tracking-tight text-white">
            Join in seconds.
            <br />
            Shop in minutes.
          </h2>
          <p className="mt-4 max-w-sm text-indigo-100">
            Create an account to save your address, track orders and checkout
            faster next time.
          </p>

          <ul className="mt-10 space-y-3 text-sm text-indigo-100">
            <li>✓ One-click style checkout with a saved address</li>
            <li>✓ Order history with live status updates</li>
            <li>✓ Wishlist-perfect cart with instant savings</li>
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-indigo-200">
          <GiftOutlined /> New here? Members get fresh deals first.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            It only takes a minute.
          </p>

          <Form
            layout="vertical"
            onFinish={handleSignup}
            requiredMark={false}
            className="mt-8"
            size="large"
          >
            <Form.Item
              label="Full name"
              name="fullname"
              rules={[
                { required: true, message: "Please enter your full name" },
                { min: 2, message: "Name is too short" },
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="Your full name"
                autoComplete="name"
              />
            </Form.Item>

            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Please enter a valid email" },
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Please choose a password" },
                { min: 6, message: "Password must be at least 6 characters" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="At least 6 characters"
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              label="Confirm password"
              name="confirmPassword"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("Passwords do not match")
                    );
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Repeat your password"
                autoComplete="new-password"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={isLoading}
              disabled={isLoading}
              className="mt-2"
            >
              Create account
            </Button>
          </Form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Signup;