"use client";

import ChildrenInterface from "@/interfaces/children.interfsce";
import {
  CreditCardOutlined,
  DashboardOutlined,
  LogoutOutlined,
  MenuOutlined,
  ReconciliationOutlined,
  ShopOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Drawer, Tag } from "antd";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FC, useState } from "react";

const MENU = [
  { href: "/admin/products", label: "Products", icon: <ShopOutlined /> },
  { href: "/admin/orders", label: "Orders", icon: <ReconciliationOutlined /> },
  { href: "/admin/payments", label: "Payments", icon: <CreditCardOutlined /> },
  { href: "/admin/users", label: "Users", icon: <UserSwitchOutlined /> },
];

const AdminLayout: FC<ChildrenInterface> = ({ children }) => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initial = session?.user?.name?.charAt(0)?.toUpperCase() || "A";
  const current = MENU.find((item) => pathname.startsWith(item.href));

  const Sidebar = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex h-full flex-col bg-slate-900 px-4 py-5 text-slate-300">
      <Link
        href="/admin/orders"
        onClick={onNavigate}
        className="flex items-center gap-2 px-2 text-lg font-black tracking-tight text-white"
      >
        <DashboardOutlined />
        Ecom<span className="text-indigo-400">Admin</span>
      </Link>

      <nav className="mt-8 flex flex-col gap-1">
        {MENU.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl bg-slate-800 p-3">
        <div className="flex items-center gap-3">
          <Avatar size={38} className="bg-indigo-500! font-semibold">
            {initial}
          </Avatar>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-white">
              {session?.user?.name}
            </p>
            <p className="truncate text-xs text-slate-400">
              {session?.user?.email}
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Link href="/" className="flex-1">
            <Button size="small" block>
              Store
            </Button>
          </Link>
          <Button
            size="small"
            block
            danger
            icon={<LogoutOutlined />}
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex-1!"
          >
            Logout
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <Link
            href="/admin/orders"
            className="flex items-center gap-2 text-base font-black tracking-tight text-slate-900"
          >
            <DashboardOutlined className="text-indigo-600" />
            EcomAdmin
          </Link>
          <div className="flex items-center gap-2">
            <Tag color="geekblue" className="m-0! rounded-full!">
              {current?.label ?? "Admin"}
            </Tag>
            <Button
              type="text"
              icon={<MenuOutlined className="text-lg" />}
              aria-label="Open admin menu"
              onClick={() => setDrawerOpen(true)}
            />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <nav className="mb-4 hidden items-center gap-2 text-sm text-slate-500 sm:flex">
              <Link href="/admin/orders" className="hover:text-indigo-600">
                Admin
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-700">
                {current?.label ?? "Dashboard"}
              </span>
            </nav>

            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
              {children}
            </div>
          </div>
        </main>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        size={280}
        styles={{ body: { padding: 0 } }}
        closable={false}
      >
        <Sidebar onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
};

export default AdminLayout;