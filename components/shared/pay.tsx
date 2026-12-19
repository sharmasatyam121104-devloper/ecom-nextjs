"use client";

import clientCatchError from "@/lib/client-catch-error";
import { formatINR } from "@/lib/format";
import { LockOutlined } from "@ant-design/icons";
import { App, Button } from "antd";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FC, useState } from "react";
import { useRazorpay, type RazorpayOrderOptions } from "react-razorpay";
import { mutate } from "swr";

interface PayInterface {
  amount: number;
}

const Pay: FC<PayInterface> = ({ amount }) => {
  const { message } = App.useApp();
  const { Razorpay } = useRazorpay();
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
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

      const options: RazorpayOrderOptions = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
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

      const rzp = new Razorpay(options);

      rzp.on("payment.failed", () => {
        message.error("Payment failed. No money was deducted — please try again.");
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
  );
};

export default Pay;