import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import OrderModel from "@/models/order.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";

// Fetch orders.
// - users only see their own PAID orders
// - admins see everything
export async function GET() {
  try {
    const auth = await getAuth();
    if (auth.error) return auth.error;

    await connectDB();

    if (auth.session.user.role === "admin") {
      const orders = await OrderModel.find()
        .sort({ createdAt: -1 })
        .populate({ path: "userId", select: "fullname email address" })
        // Legacy orders used productIds; keep populating so old rows still show titles.
        .populate({ path: "productIds", select: "title image" });

      return NextResponse.json(orders);
    }

    const orders = await OrderModel.find({
      userId: auth.session.user.id,
      paymentStatus: "paid",
    })
      .sort({ createdAt: -1 })
      .populate({ path: "productIds", select: "title image" });

    return NextResponse.json(orders);
  } catch (error) {
    return serverCatchError(error);
  }
}