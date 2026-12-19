import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import CartModel from "@/models/cart.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId } from "@/lib/validators";

// Update product quantity in the cart: { quantity: 1 | -1 }
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const { id: productId } = await context.params;
    if (!isValidObjectId(productId)) {
      return NextResponse.json({ message: "Invalid product id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const quantity = body?.quantity;

    if (quantity !== 1 && quantity !== -1) {
      return NextResponse.json({ message: "Invalid quantity" }, { status: 400 });
    }

    await connectDB();

    const product = await ProductModel.findById(productId);
    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    const userId = auth.session.user.id;
    const current = await CartModel.findOne({ userId, productId });

    if (!current) {
      return NextResponse.json({ message: "Item not found in cart" }, { status: 404 });
    }

    if (quantity === 1 && current.qauantity >= product.quantity) {
      return NextResponse.json(
        { message: `Only ${product.quantity} item(s) available.` },
        { status: 409 }
      );
    }

    const updatedCart = await CartModel.findOneAndUpdate(
      { userId, productId },
      { $inc: { qauantity: quantity } },
      { new: true }
    );

    if (updatedCart && updatedCart.qauantity <= 0) {
      await CartModel.findByIdAndDelete(updatedCart._id);
      return NextResponse.json({ message: "Item removed from cart" });
    }

    return NextResponse.json({ success: true, data: updatedCart });
  } catch (error) {
    return serverCatchError(error);
  }
}

// Remove a product from the cart
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth("user");
    if (auth.error) return auth.error;

    const { id: productId } = await context.params;
    if (!isValidObjectId(productId)) {
      return NextResponse.json({ message: "Invalid product id" }, { status: 400 });
    }

    await connectDB();

    const deleted = await CartModel.findOneAndDelete({
      userId: auth.session.user.id,
      productId,
    });

    if (!deleted) {
      return NextResponse.json(
        { message: "Item not found in cart" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Item removed from cart",
    });
  } catch (error) {
    return serverCatchError(error);
  }
}