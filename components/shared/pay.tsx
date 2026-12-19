"use client";

import clientCatchError from "@/lib/client-catch-error";
import { formatINR } from "@/lib/format";
import { LockOutlined } from "@ant-design/icons";
import { App, Button } from "antd";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FC, useState } from "react";
import { mutate } from "swr";

interface PayInterface {
  amount: number;
}

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "";

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: { description?: string };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccess) => void;
}

interface RazorpayInstance {
  on(
    event: "payment.failed",
    handler: (response: RazorpayFailure) => void
  ): void;
  open(): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

// Loaded on demand so the checkout script never runs (or warns in the
// console) unless the user actually clicks Pay.
const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(!!window.Razorpay), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(!!window.Razorpay);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const Pay: FC<PayInterface> = ({ amount }) => {
  const { message } = App.useApp();
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (!KEY_ID) {
      message.warning(
        "Payments are not configured yet. Add your Razorpay test keys to .env.local."
      );
      return;
    }

    try {
      setLoading(true);

      const profile = await axios.get("/api/user/profile");
      if (!profile.data?.address?.pincode) {
        message.warning("Please save your delivery address before checkout.");
        router.push(
          `/user/settings?callbackUrl=${encodeURIComponent("/user/carts")}`
        );
        return;
      }

      // The server builds the order from the DB cart — the amount is never
      // trusted from the client.
      const { data } = await axios.post("/api/razorpay/order", {});

      const scriptReady = await loadRazorpay();
      if (!scriptReady) {
        message.error(
          "Could not load Razorpay checkout. Check your connection and try again."
        );
        return;
      }

      const options: RazorpayOptions = {
        key: KEY_ID,
        amount: data.amount,
        currency: data.currency ?? "INR",
        name: "Ecom Shops",
        description: "Order payment",
        order_id: data.id,
        prefill: {
          name: session?.user?.name ?? "",
          email: session?.user?.email ?? "",
        },
        theme: { color: "#4f46e5" },
        handler: async (response) => {
          // Confirm server-side before telling the user it worked — the
          // webhook is not reachable in local development.
          try {
            setLoading(true);
            await axios.post("/api/razorpay/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            mutate("/api/cart");
            mutate("/api/cart?count=true");
            mutate("/api/order");
            message.success("Payment successful — your order is confirmed!");
            router.push("/user/orders");
          } catch (error) {
            clientCatchError(error);
            mutate("/api/order");
          } finally {
            setLoading(false);
          }
        },
      };

      const rzp = new window.Razorpay!(options);

      rzp.on("payment.failed", (response) => {
        message.error(
          response?.error?.description ||
            "Payment failed. No money was deducted — please try again."
        );
        mutate("/api/order");
      });

      rzp.open();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button
        type="primary"
        size="large"
        icon={<LockOutlined />}
        block
        loading={loading}
        onClick={handleCheckout}
        className="mt-2"
      >
        Pay {formatINR(amount)}
      </Button>
      {!KEY_ID && (
        <p className="mt-2 text-center text-xs text-amber-600">
          Demo mode — add Razorpay test keys to <code>.env.local</code> to
          enable checkout.
        </p>
      )}
    </div>
  );
};

export default Pay;