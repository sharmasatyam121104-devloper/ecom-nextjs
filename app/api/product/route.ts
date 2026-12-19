import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import ImageModel from "@/models/image.model";
import { getAuth } from "@/lib/auth-guard";
import serverCatchError from "@/lib/server-catch-error";
import { buildUniqueSlug } from "@/lib/product-helpers";
import { escapeRegex, validateImageFile } from "@/lib/validators";

function parseNumber(value: FormDataEntryValue | null): number {
  if (value === null || value === "") return Number.NaN;
  return Number(value);
}

// Add a new product (admin only)
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth("admin");
    if (auth.error) return auth.error;

    const formData = await req.formData();

    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const price = parseNumber(formData.get("price"));
    const discount = parseNumber(formData.get("discount") ?? "0");
    const quantity = parseNumber(formData.get("quantity") ?? "0");
    const file = formData.get("image");

    if (!title || !description) {
      return NextResponse.json(
        { message: "Title and description are required" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { message: "Price must be a positive number" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      return NextResponse.json(
        { message: "Discount must be between 0 and 100" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      return NextResponse.json(
        { message: "Quantity must be a whole number" },
        { status: 400 }
      );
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

    // Images are stored in MongoDB and served via /api/product/image/[id],
    // so uploads keep working on read-only filesystems like Vercel.
    const image = await ImageModel.create({
      data: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });

    const product = await ProductModel.create({
      title,
      description,
      price: Math.round(price * 100) / 100,
      discount,
      quantity,
      slug: await buildUniqueSlug(title),
      image: `/api/product/image/${image._id.toString()}`,
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return serverCatchError(error);
  }
}

// Fetch products (public) — supports ?search=, ?page=, ?limit=, ?slug=true
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") ?? "").trim();
    const slugQuery = searchParams.get("slug");
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 16));

    await connectDB();

    if (slugQuery) {
      const slugs = await ProductModel.distinct("slug");
      return NextResponse.json({ slugs });
    }

    const filter = search
      ? { title: { $regex: escapeRegex(search), $options: "i" } }
      : {};

    const [products, totalNoProduct] = await Promise.all([
      ProductModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      ProductModel.countDocuments(filter),
    ]);

    return NextResponse.json({ products, totalNoProduct });
  } catch (error) {
    return serverCatchError(error);
  }
}