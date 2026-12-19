"use client";

import ChildrenInterface from "@/interfaces/children.interfsce";
import {
  LogoutOutlined,
  MenuOutlined,
  ReconciliationOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Drawer } from "antd";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FC, useState } from "react";
import Logo from "../shared/Logo";

const MENU = [
  { href: "/user/carts", label: "My cart", icon: <ShoppingCartOutlined /> },
  { href: "/user/orders", label: "My orders", icon: <ReconciliationOutlined /> },
  { href: "/user/settings", label: "Settings", icon: <SettingOutlined /> },
];

const UserLayout: FC<ChildrenInterface> = ({ children }) => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initial = session?.user?.name?.charAt(0)?.toUpperCase() || "U";

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex flex-col gap-1">
      {MENU.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const UserCard = () => (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="flex items-center gap-3">
        <Avatar size={40} className="bg-indigo-500! font-semibold">
          {initial}
        </Avatar>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-slate-900">
            {session?.user?.name}
          </p>
          <p className="truncate text-xs text-slate-500">
            {session?.user?.email}
          </p>
        </div>
      </div>
      <Button
        block
        size="small"
        icon={<LogoutOutlined />}
        onClick={() => signOut({ callbackUrl: "/" })}
        className="mt-3"
      >
        Logout
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
        <Link href="/" aria-label="Ecom Shops home">
          <Logo />
        </Link>

        <div className="mt-8 flex-1">
          <NavLinks />
        </div>

        <UserCard />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/" aria-label="Ecom Shops home">
            <Logo />
          </Link>
          <Button
            type="text"
            icon={<MenuOutlined className="text-lg" />}
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
          />
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-indigo-600">
                Home
              </Link>
              <span className="mx-2">/</span>
              <span className="text-slate-700">
                {MENU.find((item) => pathname.startsWith(item.href))?.label ??
                  "Account"}
              </span>
            </nav>
            {children}
          </div>
        </main>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        size={280}
        title={<Logo />}
      >
        <div className="flex h-full flex-col">
          <NavLinks onNavigate={() => setDrawerOpen(false)} />
          <div className="mt-auto pt-6">
            <UserCard />
          </div>
        </div>
      </Drawer>
    </div>
  );
};

export default UserLayout;