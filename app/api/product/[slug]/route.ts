import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import ImageModel from "@/models/image.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId } from "@/lib/validators";

// Fetch a single product by slug (public)
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;

    await connectDB();
    const product = await ProductModel.findOne({ slug });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    return serverCatchError(error);
  }
}

// Update a product by id (admin only)
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    const { slug: id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid product id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const updateData: Record<string, string | number> = {};

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return NextResponse.json({ message: "Title cannot be empty" }, { status: 400 });
      }
      updateData.title = body.title.trim();
    }

    if (body.description !== undefined) {
      if (typeof body.description !== "string" || !body.description.trim()) {
        return NextResponse.json(
          { message: "Description cannot be empty" },
          { status: 400 }
        );
      }
      updateData.description = body.description.trim();
    }

    if (body.price !== undefined) {
      if (typeof body.price !== "number" || body.price < 0) {
        return NextResponse.json(
          { message: "Price must be a positive number" },
          { status: 400 }
        );
      }
      updateData.price = Math.round(body.price * 100) / 100;
    }

    if (body.discount !== undefined) {
      if (
        typeof body.discount !== "number" ||
        body.discount < 0 ||
        body.discount > 100
      ) {
        return NextResponse.json(
          { message: "Discount must be between 0 and 100" },
          { status: 400 }
        );
      }
      updateData.discount = body.discount;
    }

    if (body.quantity !== undefined) {
      if (!Number.isInteger(body.quantity) || body.quantity < 0) {
        return NextResponse.json(
          { message: "Quantity must be a whole number" },
          { status: 400 }
        );
      }
      updateData.quantity = body.quantity;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { message: "At least one field is required to update" },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await ProductModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json(product);
  } catch (error) {
    return serverCatchError(error);
  }
}

// Delete a product by id (admin only)
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    const { slug: id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid product id" }, { status: 400 });
    }

    await connectDB();

    const product = await ProductModel.findByIdAndDelete(id);

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    // Best-effort cleanup of the stored image.
    const imageId = product.image.match(/^\/api\/product\/image\/([a-f0-9]{24})$/)?.[1];
    if (imageId) {
      await ImageModel.findByIdAndDelete(imageId).catch(() => undefined);
    }

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json(product);
  } catch (error) {
    return serverCatchError(error);
  }
}