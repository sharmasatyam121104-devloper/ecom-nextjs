import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import UserModel from "@/models/user.models";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";

const FIELDS = ["mobile", "street", "area", "city", "state", "pincode"] as const;

export async function GET() {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    await connectDB();
    const user = await UserModel.findById(auth.session.user.id).select(
      "address fullname email"
    );

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      address: user.address ?? null,
      fullname: user.fullname,
      email: user.email,
    });
  } catch (error) {
    return serverCatchError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const address: Record<string, string> = {};

    for (const field of FIELDS) {
      const value = typeof body?.[field] === "string" ? body[field].trim() : "";
      if (!value) {
        const label = field.charAt(0).toUpperCase() + field.slice(1);
        return NextResponse.json(
          { message: `${label} is required` },
          { status: 422 }
        );
      }
      address[field] = value;
    }

    if (!/^[0-9]{10}$/.test(address.mobile)) {
      return NextResponse.json(
        { message: "Mobile number must be 10 digits" },
        { status: 422 }
      );
    }

    if (!/^[0-9]{6}$/.test(address.pincode)) {
      return NextResponse.json(
        { message: "Pincode must be 6 digits" },
        { status: 422 }
      );
    }

    await connectDB();

    const user = await UserModel.findByIdAndUpdate(
      auth.session.user.id,
      { address },
      { new: true, runValidators: true }
    ).select("address");

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Address updated", address: user.address });
  } catch (error) {
    return serverCatchError(error);
  }
}