import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import UserModel from "@/models/user.models";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";

export async function GET() {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    await connectDB();

    // password has `select: false` in the schema, so it is never returned.
    const users = await UserModel.find({ role: { $ne: "admin" } }).sort({
      createdAt: -1,
    });

    return NextResponse.json(users);
  } catch (error) {
    return serverCatchError(error);
  }
}