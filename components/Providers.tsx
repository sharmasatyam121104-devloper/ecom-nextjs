"use client";

import ChildrenInterface from "@/interfaces/children.interfsce";
import { setMessageApi } from "@/lib/antd-message";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App as AntdApp, ConfigProvider } from "antd";
import { SessionProvider } from "next-auth/react";
import { useEffect } from "react";

const theme = {
  token: {
    colorPrimary: "#4f46e5",
    colorInfo: "#4f46e5",
    colorLink: "#4f46e5",
    borderRadius: 10,
    fontFamily:
      "var(--font-inter), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  components: {
    Button: {
      controlHeight: 40,
      fontWeight: 600,
    },
    Card: {
      borderRadiusLG: 14,
    },
    Table: {
      headerBg: "#f8fafc",
    },
  },
};

const MessageBridge = () => {
  const { message } = AntdApp.useApp();
  useEffect(() => {
    setMessageApi(message);
  }, [message]);
  return null;
};

const Providers = ({ children }: ChildrenInterface) => {
  return (
    <SessionProvider>
      <AntdRegistry layer>
        <ConfigProvider theme={theme}>
          <AntdApp>
            <MessageBridge />
            {children}
          </AntdApp>
        </ConfigProvider>
      </AntdRegistry>
    </SessionProvider>
  );
};

export default Providers;