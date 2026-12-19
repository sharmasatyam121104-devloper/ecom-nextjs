import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ImageModel from "@/models/image.model";
import { isValidObjectId } from "@/lib/validators";

export const runtime = "nodejs";

// Serves product images stored in MongoDB.
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "Image not found" }, { status: 404 });
    }

    await connectDB();

    const image = await ImageModel.findById(id);
    if (!image) {
      return NextResponse.json({ message: "Image not found" }, { status: 404 });
    }

    return new Response(new Uint8Array(image.data), {
      headers: {
        "Content-Type": image.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("[api] image fetch failed:", error);
    return NextResponse.json({ message: "Image not found" }, { status: 500 });
  }
}