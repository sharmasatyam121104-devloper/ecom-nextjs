import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import CartModel from "@/models/cart.model";
import OrderModel, { OrderItem } from "@/models/order.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import getPrice from "@/lib/priceCalculate";
import { round2 } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const KEY_ID = process.env.RAZORPAY_KEY_ID ?? "";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET ?? "";

// Instantiated lazily so the module can be imported (e.g. during build)
// without Razorpay credentials configured.
function getRazorpay() {
  if (!KEY_ID || !KEY_SECRET) return null;
  return new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
}

interface PopulatedProduct {
  _id: import("mongoose").Types.ObjectId;
  title: string;
  image: string;
  price: number;
  discount: number;
  quantity: number;
}

// Creates a Razorpay order for the CURRENT CART.
// The payable amount is always computed server-side from database prices —
// the client can never influence it.
export async function POST(req: import("next/server").NextRequest) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const rzp = getRazorpay();
    if (!rzp) {
      return NextResponse.json(
        { message: "Payments are not configured yet. Please try again later." },
        { status: 503 }
      );
    }

    const limiter = rateLimit(
      `checkout:${auth.session.user.id}:${clientIp(req)}`,
      10,
      60 * 1000
    );
    if (!limiter.ok) {
      return NextResponse.json(
        { message: `Too many checkout attempts. Try again in ${limiter.retryAfter}s.` },
        { status: 429 }
      );
    }

    await connectDB();

    const carts = await CartModel.find({
      userId: auth.session.user.id,
    }).populate<{ productId: PopulatedProduct | null }>("productId");

    const items: OrderItem[] = [];

    for (const cart of carts) {
      const product = cart.productId;
      if (!product) continue; // product was deleted

      if (product.quantity <= 0) {
        return NextResponse.json(
          {
            message: `"${product.title}" is out of stock. Please remove it from your cart.`,
          },
          { status: 409 }
        );
      }

      items.push({
        productId: product._id,
        title: product.title,
        image: product.image,
        price: product.price,
        discount: product.discount ?? 0,
        quantity: Math.min(cart.qauantity, product.quantity),
      });
    }

    if (items.length === 0) {
      return NextResponse.json(
        { message: "Your cart is empty." },
        { status: 400 }
      );
    }

    const grossTotal = round2(
      items.reduce(
        (sum, item) => sum + getPrice(item.price, item.discount) * item.quantity,
        0
      )
    );

    if (grossTotal <= 0) {
      return NextResponse.json(
        { message: "Order total must be greater than zero." },
        { status: 400 }
      );
    }

    const order = await OrderModel.create({
      userId: auth.session.user.id,
      items,
      grossTotal,
      status: "processing",
      paymentStatus: "pending",
    });

    try {
      const rzpOrder = await rzp.orders.create({
        amount: Math.round(grossTotal * 100),
        currency: "INR",
        receipt: order.userOrderId,
        notes: { orderId: order._id.toString() },
      });

      order.razorpayOrderId = rzpOrder.id;
      await order.save();

      return NextResponse.json({
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        orderId: order._id.toString(),
      });
    } catch (error) {
      order.paymentStatus = "failed";
      await order.save();
      throw error;
    }
  } catch (error) {
    return serverCatchError(error);
  }
}