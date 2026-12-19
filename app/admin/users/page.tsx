import type { Metadata } from "next";
import Users from "@/components/admin/Users";

export const metadata: Metadata = {
  title: "Users · Admin",
  robots: { index: false },
};

const UsersRouter = () => {
  return <Users />;
};

export default UsersRouter;