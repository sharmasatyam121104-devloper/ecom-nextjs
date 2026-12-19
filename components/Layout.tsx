"use client";

import ChildrenInterface from "@/interfaces/children.interfsce";
import fetcher from "@/lib/fetcher";
import {
  AppstoreOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuOutlined,
  ReconciliationOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Drawer, Dropdown, type MenuProps } from "antd";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import Logo from "./shared/Logo";

const HIDDEN_PREFIXES = ["/admin", "/user", "/login", "/signup", "/auth-failed"];

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
];

const Layout = ({ children }: ChildrenInterface) => {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isHidden = HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isUser = session?.user?.role === "user";
  const isAdmin = session?.user?.role === "admin";

  const { data: cartCount } = useSWR<number>(
    isUser && !isHidden ? "/api/cart?count=true" : null,
    fetcher
  );

  if (isHidden) {
    return <>{children}</>;
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const accountItems: MenuProps["items"] = [
    {
      key: "profile",
      disabled: true,
      label: (
        <div className="px-1 py-1">
          <p className="font-semibold text-slate-900">{session?.user?.name}</p>
          <p className="text-xs text-slate-500">{session?.user?.email}</p>
        </div>
      ),
    },
    { type: "divider" },
    ...(isUser
      ? [
          {
            key: "orders",
            icon: <ReconciliationOutlined />,
            label: <Link href="/user/orders">My orders</Link>,
          },
          {
            key: "settings",
            icon: <SettingOutlined />,
            label: <Link href="/user/settings">Settings</Link>,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: "dashboard",
            icon: <ShoppingOutlined />,
            label: <Link href="/admin/orders">Admin dashboard</Link>,
          },
        ]
      : []),
    { type: "divider" },
    { key: "logout", icon: <LogoutOutlined />, label: "Logout", danger: true },
  ];

  const onAccountClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "logout") signOut({ callbackUrl: "/" });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-8">
            <Link
              href="/"
              aria-label="Ecom Shops home"
              className="flex shrink-0 items-center"
            >
              <Logo />
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    isActive(link.href)
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isUser && (
              <Link
                href="/user/carts"
                aria-label="Open cart"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Badge count={cartCount ?? 0} size="small" color="#4f46e5">
                  <ShoppingCartOutlined className="text-xl" />
                </Badge>
              </Link>
            )}

            {status === "unauthenticated" && (
              <div className="flex items-center gap-2">
                <Link href="/login" className="hidden sm:block">
                  <Button type="text">Login</Button>
                </Link>
                <Link href="/signup">
                  <Button type="primary">Sign up</Button>
                </Link>
              </div>
            )}

            {session?.user && (
              <Dropdown
                menu={{ items: accountItems, onClick: onAccountClick }}
                trigger={["click"]}
              >
                <button
                  aria-label="Account menu"
                  className="rounded-full ring-2 ring-transparent transition hover:ring-indigo-200"
                >
                  <Avatar
                    size={40}
                    className="bg-indigo-500! font-semibold"
                  >
                    {session.user.name?.charAt(0)?.toUpperCase()}
                  </Avatar>
                </button>
              </Dropdown>
            )}

            <Button
              type="text"
              className="md:hidden!"
              onClick={() => setDrawerOpen(true)}
              icon={<MenuOutlined className="text-lg" />}
              aria-label="Open menu"
            />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
              A modern demo storefront built with Next.js, MongoDB and
              Razorpay — browse, add to cart and pay securely.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Shop
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/" className="text-slate-600 hover:text-indigo-600">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/products"
                  className="text-slate-600 hover:text-indigo-600"
                >
                  All products
                </Link>
              </li>
              {isUser && (
                <li>
                  <Link
                    href="/user/orders"
                    className="text-slate-600 hover:text-indigo-600"
                  >
                    My orders
                  </Link>
                </li>
              )}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Account
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {session?.user ? (
                <>
                  <li>
                    <Link
                      href={isAdmin ? "/admin/orders" : "/user/settings"}
                      className="text-slate-600 hover:text-indigo-600"
                    >
                      {isAdmin ? "Admin dashboard" : "Delivery address"}
                    </Link>
                  </li>
                  <li>
                    <button
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="text-slate-600 hover:text-indigo-600"
                    >
                      Logout
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      href="/login"
                      className="text-slate-600 hover:text-indigo-600"
                    >
                      Login
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/signup"
                      className="text-slate-600 hover:text-indigo-600"
                    >
                      Create account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 py-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Ecom Shops. Built with Next.js &
          Razorpay.
        </div>
      </footer>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="right"
        size={300}
        title={<Logo />}
      >
        <nav className="flex flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                isActive(link.href)
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {link.href === "/" ? <HomeOutlined /> : <AppstoreOutlined />}
              {link.label}
            </Link>
          ))}

          {isUser && (
            <>
              <Link
                href="/user/carts"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <ShoppingCartOutlined /> Cart
                {cartCount ? ` (${cartCount})` : ""}
              </Link>
              <Link
                href="/user/orders"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <ReconciliationOutlined /> My orders
              </Link>
              <Link
                href="/user/settings"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <SettingOutlined /> Settings
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              href="/admin/orders"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <ShoppingOutlined /> Admin dashboard
            </Link>
          )}
        </nav>

        <div className="mt-6 border-t border-slate-100 pt-6">
          {session?.user ? (
            <Button
              block
              danger
              icon={<LogoutOutlined />}
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              Logout
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login" onClick={() => setDrawerOpen(false)}>
                <Button block>Login</Button>
              </Link>
              <Link href="/signup" onClick={() => setDrawerOpen(false)}>
                <Button block type="primary">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </Drawer>
    </div>
  );
};

export default Layout;