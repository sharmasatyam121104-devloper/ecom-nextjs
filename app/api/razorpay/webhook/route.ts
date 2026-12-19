import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import CartModel from "@/models/cart.model";
import OrderModel from "@/models/order.model";
import ProductModel from "@/models/product.model";
import PaymentModel from "@/models/payment.model";
import serverCatchError from "@/lib/server-catch-error";

function isValidSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(signature);

  return (
    expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();

    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      console.error("[webhook] RAZORPAY_WEBHOOK_SECRET is not configured");
      return NextResponse.json(
        { message: "Webhook not configured" },
        { status: 500 }
      );
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature || !isValidSignature(rawBody, signature, secret)) {
      return NextResponse.json(
        { message: "Invalid signature" },
        { status: 400 }
      );
    }

    const body = JSON.parse(rawBody);
    const paymentEntity = body?.payload?.payment?.entity;
    if (!paymentEntity?.order_id) {
      return NextResponse.json({ success: true });
    }

    await connectDB();

    if (body.event === "payment.failed") {
      await OrderModel.updateOne(
        { razorpayOrderId: paymentEntity.order_id, paymentStatus: "pending" },
        { paymentStatus: "failed" }
      );
      return NextResponse.json({ success: true });
    }

    if (body.event !== "payment.captured") {
      return NextResponse.json({ success: true });
    }

    const paymentId: string = paymentEntity.id;
    const order = await OrderModel.findOne({
      razorpayOrderId: paymentEntity.order_id,
    });

    if (!order) {
      console.error("[webhook] order not found for", paymentEntity.order_id);
      return NextResponse.json({ success: true });
    }

    // Idempotency: Razorpay retries webhooks, and duplicate deliveries must
    // not create duplicate orders/payments.
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ success: true });
    }

    // The captured amount must match what we charged for this order.
    const expectedAmount = Math.round(order.grossTotal * 100);
    if (expectedAmount !== paymentEntity.amount) {
      console.error("[webhook] amount mismatch", {
        orderId: order._id.toString(),
        expectedAmount,
        receivedAmount: paymentEntity.amount,
      });
      return NextResponse.json({ success: true });
    }

    order.paymentStatus = "paid";
    order.paymentId = paymentId;
    await order.save();

    await PaymentModel.updateOne(
      { paymentId },
      {
        $setOnInsert: {
          userId: order.userId,
          orderId: order._id,
          paymentId,
          amount: order.grossTotal,
          currency: paymentEntity.currency ?? "INR",
          status: paymentEntity.status ?? "captured",
          method: paymentEntity.method ?? "",
          tax: paymentEntity.tax ?? 0,
          fee: paymentEntity.fee ?? 0,
          vendor: "razorpay",
        },
      },
      { upsert: true }
    );

    // Reduce stock atomically, clamped at zero.
    const purchasedItems = Array.isArray(order.items) ? order.items : [];

    await Promise.all(
      purchasedItems.map((item) =>
        ProductModel.updateOne({ _id: item.productId }, [
          {
            $set: {
              quantity: { $max: [0, { $subtract: ["$quantity", item.quantity] }] },
            },
          },
        ])
      )
    );

    // Remove the purchased items from the cart.
    await CartModel.deleteMany({
      userId: order.userId,
      productId: { $in: purchasedItems.map((item) => item.productId) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverCatchError(error);
  }
}