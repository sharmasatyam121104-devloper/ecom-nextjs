import type { Metadata } from "next";
import Signup from "@/components/Signup";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false },
};

const SignupRouter = () => {
  return <Signup />;
};

export default SignupRouter;