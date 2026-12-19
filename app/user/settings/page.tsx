import type { Metadata } from "next";
import Settings from "@/components/user/Settings";

export const metadata: Metadata = {
  title: "Settings",
};

const SettingRouter = () => {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Account settings
      </h1>
      <Settings />
    </div>
  );
};

export default SettingRouter;