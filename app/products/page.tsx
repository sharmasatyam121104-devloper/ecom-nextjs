import type { Metadata } from "next";
import ProductExplorer from "@/components/products/ProductExplorer";

export const metadata: Metadata = {
  title: "All products",
  description: "Browse the complete Ecom Shops catalog.",
};

const ProductsPage = () => {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        All products
      </h1>
      <p className="mt-1 text-slate-500">
        Search the catalog, check stock and add items to your cart.
      </p>

      <div className="mt-8">
        <ProductExplorer />
      </div>
    </div>
  );
};

export default ProductsPage;