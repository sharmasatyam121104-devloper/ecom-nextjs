import type { Metadata } from "next";
import Orders from "@/components/user/Order";

export const metadata: Metadata = {
  title: "My orders",
};

const OrderRouter = () => {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        My orders
      </h1>
      <Orders />
    </div>
  );
};

export default OrderRouter;