import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import OrderModel from "@/models/order.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId } from "@/lib/validators";

const VALID_STATUSES = ["processing", "dispatched", "delivered", "returned"];

// Update the status of an order (admin only)
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid order id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const status = body?.status;

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ message: "Invalid order status" }, { status: 400 });
    }

    await connectDB();

    const order = await OrderModel.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    return serverCatchError(error);
  }
}