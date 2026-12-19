import type { Metadata } from "next";
import Payments from "@/components/admin/Payments";

export const metadata: Metadata = {
  title: "Payments · Admin",
  robots: { index: false },
};

const PaymentRouter = () => {
  return <Payments />;
};

export default PaymentRouter;