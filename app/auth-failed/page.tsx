import type { Metadata } from "next";
import AuthFailed from "@/components/AuthFailed";

export const metadata: Metadata = {
  title: "Authentication failed",
  robots: { index: false },
};

const AuthFailedRouter = () => {
  return <AuthFailed />;
};

export default AuthFailedRouter;