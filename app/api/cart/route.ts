import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import CartModel from "@/models/cart.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId } from "@/lib/validators";

// Add a product to the cart (user only)
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const productId = body?.productId;
    const requested = Number.isInteger(body?.quantity)
      ? Math.max(1, Number(body.quantity))
      : 1;

    if (!isValidObjectId(productId)) {
      return NextResponse.json(
        { message: "Please provide a valid product id." },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await ProductModel.findById(productId);
    if (!product) {
      return NextResponse.json({ message: "Product not found." }, { status: 404 });
    }

    if (product.quantity <= 0) {
      return NextResponse.json(
        { message: "This product is out of stock." },
        { status: 409 }
      );
    }

    const userId = auth.session.user.id;
    const existing = await CartModel.findOne({ userId, productId });

    if (existing && existing.qauantity + requested > product.quantity) {
      return NextResponse.json(
        {
          message: `Only ${product.quantity} item(s) available. Your cart already has ${existing.qauantity}.`,
        },
        { status: 409 }
      );
    }

    const cart = await CartModel.findOneAndUpdate(
      { userId, productId },
      {
        $inc: { qauantity: requested },
        $setOnInsert: { userId, productId },
      },
      { new: true, upsert: true }
    );

    return NextResponse.json(cart);
  } catch (error) {
    return serverCatchError(error);
  }
}

// Fetch the cart for the logged-in user (user only)
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    await connectDB();
    const userId = auth.session.user.id;
    const { searchParams } = new URL(req.url);

    // Badge count = total units, not number of rows.
    if (searchParams.get("count")) {
      const [result] = await CartModel.aggregate<{ total: number }>([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        { $group: { _id: null, total: { $sum: "$qauantity" } } },
      ]);
      return NextResponse.json(result?.total ?? 0);
    }

    const cart = await CartModel.find({ userId })
      .sort({ createdAt: -1 })
      .populate("productId");

    // Drop rows whose product was deleted.
    return NextResponse.json(cart.filter((item) => item.productId));
  } catch (error) {
    return serverCatchError(error);
  }
}