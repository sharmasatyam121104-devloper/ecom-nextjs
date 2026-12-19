import type { Metadata } from "next";
import Login from "@/components/Login";

export const metadata: Metadata = {
  title: "Login",
  robots: { index: false },
};

const loginRouter = () => {
  return <Login />;
};

export default loginRouter;