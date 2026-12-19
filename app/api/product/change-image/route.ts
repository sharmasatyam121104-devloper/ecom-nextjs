import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import ImageModel from "@/models/image.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { isValidObjectId, validateImageFile } from "@/lib/validators";

// Change the image of a product (admin only)
export async function PUT(req: NextRequest) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    const formData = await req.formData();
    const id = String(formData.get("id") ?? "");
    const file = formData.get("image");

    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid product id" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Product image is required" },
        { status: 400 }
      );
    }

    const imageError = validateImageFile(file);
    if (imageError) {
      return NextResponse.json({ message: imageError }, { status: 400 });
    }

    await connectDB();

    const image = await ImageModel.create({
      data: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });

    const product = await ProductModel.findByIdAndUpdate(
      id,
      { $set: { image: `/api/product/image/${image._id.toString()}` } },
      { new: true }
    );

    if (!product) {
      await ImageModel.findByIdAndDelete(image._id).catch(() => undefined);
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({ message: "Image changed", product });
  } catch (error) {
    return serverCatchError(error);
  }
}