import type { Metadata } from "next";
import Orders from "@/components/admin/Orders";

export const metadata: Metadata = {
  title: "Orders · Admin",
  robots: { index: false },
};

const OrderRouter = () => {
  return <Orders />;
};

export default OrderRouter;