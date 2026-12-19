import type { Metadata } from "next";
import Products from "@/components/admin/Products";

export const metadata: Metadata = {
  title: "Products · Admin",
  robots: { index: false },
};

const ProductsRouter = () => {
  return <Products />;
};

export default ProductsRouter;