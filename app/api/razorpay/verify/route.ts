import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import OrderModel from "@/models/order.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { finalizeOrderPayment } from "@/lib/razorpay-finalize";

// Verifies the Razorpay checkout signature client-side flow, so orders are
// confirmed immediately even when the webhook is not reachable (e.g. local
// development). The webhook remains the source of truth in production.
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const razorpayOrderId: string | undefined = body?.razorpay_order_id;
    const razorpayPaymentId: string | undefined = body?.razorpay_payment_id;
    const razorpaySignature: string | undefined = body?.razorpay_signature;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { message: "Missing payment details." },
        { status: 400 }
      );
    }

    const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
    if (!secret) {
      return NextResponse.json(
        { message: "Payments are not configured yet. Please try again later." },
        { status: 503 }
      );
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(razorpaySignature);

    const valid =
      expectedBuffer.length === receivedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

    if (!valid) {
      return NextResponse.json(
        { message: "Payment verification failed. No money was deducted." },
        { status: 400 }
      );
    }

    await connectDB();

    const order = await OrderModel.findOne({
      razorpayOrderId,
      userId: auth.session.user.id,
    });

    if (!order) {
      return NextResponse.json({ message: "Order not found." }, { status: 404 });
    }

    await finalizeOrderPayment(order, { paymentId: razorpayPaymentId });

    return NextResponse.json({
      success: true,
      orderId: order._id.toString(),
      userOrderId: order.userOrderId,
    });
  } catch (error) {
    return serverCatchError(error);
  }
}