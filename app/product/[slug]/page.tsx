import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Product from "@/components/Product";
import ProductDetail, {
  type DetailProduct,
} from "@/components/ProductDetail";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import Link from "next/link";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params;
    await connectDB();
    const product = await ProductModel.findOne({ slug }).lean();

    if (!product) return { title: "Product not found" };

    const description = product.description.slice(0, 160);

    return {
      title: product.title,
      description,
      openGraph: {
        title: product.title,
        description,
        images: product.image?.startsWith("/") ? [product.image] : undefined,
      },
    };
  } catch {
    return { title: "Product" };
  }
}

const ProductSlugPage = async ({ params }: PageProps) => {
  const { slug } = await params;

  let product = null;
  let related: unknown[] = [];

  try {
    await connectDB();
    product = await ProductModel.findOne({ slug }).lean();

    if (product) {
      related = await ProductModel.find({ _id: { $ne: product._id } })
        .sort({ createdAt: -1 })
        .limit(4)
        .lean();
    }
  } catch (error) {
    console.error("[product page] failed to load product:", error);
  }

  if (!product) {
    notFound();
  }

  const detail = JSON.parse(JSON.stringify(product)) as DetailProduct;
  const relatedProducts = JSON.parse(JSON.stringify(related));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-indigo-600">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link href="/products" className="hover:text-indigo-600">
          Products
        </Link>
        <span className="mx-2">/</span>
        <span className="capitalize text-slate-700">{detail.title}</span>
      </nav>

      <ProductDetail product={detail} />

      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            You may also like
          </h2>
          <div className="mt-6">
            <Product
              data={{
                products: relatedProducts,
                totalNoProduct: relatedProducts.length,
              }}
            />
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductSlugPage;