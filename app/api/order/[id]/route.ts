import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import OrderModel from "@/models/order.model";
import CartModel from "@/models/cart.model";
import ProductModel from "@/models/product.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId } from "@/lib/validators";

const VALID_STATUSES = [
  "processing",
  "dispatched",
  "delivered",
  "returned",
  "cancelled",
];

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

    const order = await OrderModel.findById(id);
    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const wasCancelled = order.status === "cancelled";
    order.status = status;
    await order.save();

    // Cancelling a PAID order refunds the purchase: payment success already
    // removed the items from the cart and reduced stock, so put both back.
    // Unpaid orders never touched the cart or stock, hence nothing to restore.
    if (status === "cancelled" && !wasCancelled && order.paymentStatus === "paid") {
      const items = Array.isArray(order.items) ? order.items : [];
      await Promise.all(
        items.flatMap((item) => [
          CartModel.findOneAndUpdate(
            { userId: order.userId, productId: item.productId },
            { $inc: { qauantity: item.quantity } },
            { upsert: true }
          ),
          ProductModel.updateOne(
            { _id: item.productId },
            { $inc: { quantity: item.quantity } }
          ),
        ])
      );
    }

    return NextResponse.json(order);
  } catch (error) {
    return serverCatchError(error);
  }
}