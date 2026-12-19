import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PaymentModel from "@/models/payment.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";

// Get all payments (admin only).
// Payments are created exclusively by the Razorpay webhook, never by clients.
export async function GET() {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    await connectDB();

    const payments = await PaymentModel.find()
      .sort({ createdAt: -1 })
      .populate("userId", "fullname email")
      .populate("orderId", "userOrderId");

    return NextResponse.json(payments);
  } catch (error) {
    return serverCatchError(error);
  }
}