import Link from "next/link";
import Product from "@/components/Product";
import { connectDB } from "@/lib/db";
import ProductModel from "@/models/product.model";
import type { ProductInterface } from "@/interfaces/productDataRes.interface";

// Products come from MongoDB and must always reflect the latest catalog, so
// the page is rendered per request instead of being baked at build time.
export const dynamic = "force-dynamic";

const STEPS = [
  {
    title: "Browse the catalog",
    description:
      "Explore every product with live stock, pricing and discounts on the Products page.",
  },
  {
    title: "Add to cart",
    description:
      "Pick your quantities — the cart validates stock and shows savings instantly.",
  },
  {
    title: "Pay securely",
    description:
      "Checkout through Razorpay (UPI, cards, netbanking) and track your order status.",
  },
];

export default async function HomePage() {
  let products: ProductInterface[] = [];

  try {
    await connectDB();
    const docs = await ProductModel.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
    products = JSON.parse(JSON.stringify(docs));
  } catch (error) {
    console.error("[home] failed to load products:", error);
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20">
              New season · Fresh picks
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              Everything you love,
              <br className="hidden sm:block" /> delivered to your doorstep.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-indigo-100 sm:text-lg">
              Browse the catalog, add to cart and pay securely with Razorpay.
              Your orders are tracked from checkout to delivery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
              >
                Shop products
              </Link>
              <Link
                href="/signup"
                className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Create an account
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-indigo-100">
              <span>✓ Secure Razorpay payments</span>
              <span>✓ Live order status</span>
              <span>✓ Mobile friendly</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Featured products
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Handpicked picks from the latest arrivals.
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all →
          </Link>
        </div>

        <div className="mt-8">
          <Product data={{ products, totalNoProduct: products.length }} />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200 sm:p-12">
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            How it works
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
                  {index + 1}
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}