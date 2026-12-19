import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const { pathname } = req.nextUrl;

  const isAdminPanel = pathname.startsWith("/admin");
  const isUserPanel = pathname.startsWith("/user");
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (!token && (isAdminPanel || isUserPanel)) {
    const login = new URL("/login", req.url);
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  if (token) {
    const role = token.role as string | undefined;

    if (isAdminPanel && role !== "admin") {
      return NextResponse.redirect(new URL("/auth-failed", req.url));
    }

    if (isUserPanel && role !== "user") {
      return NextResponse.redirect(new URL("/auth-failed", req.url));
    }

    if (isAuthPage && role === "user") {
      return NextResponse.redirect(new URL("/user/orders", req.url));
    }

    if (isAuthPage && role === "admin") {
      return NextResponse.redirect(new URL("/admin/orders", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/signup", "/user/:path*", "/admin/:path*"],
};