"use client";

import Product from "@/components/Product";
import ProductsResponseInterface from "@/interfaces/productDataRes.interface";
import { debounce } from "@/lib/debounce";
import fetcher from "@/lib/fetcher";
import { Empty, Input, Pagination, Result, Skeleton } from "antd";
import { useMemo, useState } from "react";
import useSWR from "swr";

const PAGE_SIZE = 12;

const ProductExplorer = () => {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const applySearch = useMemo(
    () =>
      debounce((value: string) => {
        setSearch(value);
        setPage(1);
      }, 400),
    []
  );

  const key = `/api/product?page=${page}&limit=${PAGE_SIZE}${
    search ? `&search=${encodeURIComponent(search)}` : ""
  }`;

  const { data, error, isLoading } = useSWR<ProductsResponseInterface>(
    key,
    fetcher,
    { keepPreviousData: true }
  );

  return (
    <div className="space-y-8">
      <Input.Search
        size="large"
        allowClear
        placeholder="Search products by name..."
        value={searchInput}
        onChange={(event) => {
          setSearchInput(event.target.value);
          applySearch(event.target.value.trim());
        }}
        className="max-w-md"
        aria-label="Search products"
      />

      {error ? (
        <Result
          status="error"
          title="Could not load products"
          subTitle={error.message}
        />
      ) : isLoading && !data ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <Skeleton.Image active className="h-40! w-full!" />
              <Skeleton active paragraph={{ rows: 2 }} className="mt-4" />
            </div>
          ))}
        </div>
      ) : data && data.products.length > 0 ? (
        <>
          <p className="text-sm text-slate-500">
            {data.totalNoProduct} product
            {data.totalNoProduct === 1 ? "" : "s"}
            {search ? ` matching “${search}”` : ""}
          </p>

          <Product data={data} />

          {data.totalNoProduct > PAGE_SIZE && (
            <div className="flex justify-center pt-4">
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={data.totalNoProduct}
                onChange={(nextPage) => {
                  setPage(nextPage);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                showSizeChanger={false}
              />
            </div>
          )}
        </>
      ) : (
        <Empty
          description={
            search
              ? `No products match “${search}”`
              : "No products yet — please check back soon."
          }
        />
      )}
    </div>
  );
};

export default ProductExplorer;