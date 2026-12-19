import type { Metadata } from "next";
import Carts from "@/components/user/Carts";

export const metadata: Metadata = {
  title: "My cart",
};

const CartRouter = () => {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        My cart
      </h1>
      <Carts />
    </div>
  );
};

export default CartRouter;