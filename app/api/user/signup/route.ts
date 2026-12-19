import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import UserModel from "@/models/user.models";
import serverCatchError from "@/lib/server-catch-error";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const limiter = rateLimit(`signup:${clientIp(req)}`, 5, 10 * 60 * 1000);
    if (!limiter.ok) {
      return NextResponse.json(
        { message: `Too many attempts. Please try again in ${limiter.retryAfter}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const fullname = typeof body?.fullname === "string" ? body.fullname.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!fullname || !email || !password) {
      return NextResponse.json(
        { message: "All fields are required" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectDB();

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { message: "Email already registered" },
        { status: 409 }
      );
    }

    await UserModel.create({ fullname, email, password });

    return NextResponse.json({ message: "Signup success" }, { status: 201 });
  } catch (error) {
    return serverCatchError(error);
  }
}