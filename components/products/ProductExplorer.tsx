"use client";

import Product from "@/components/Product";
import ProductsResponseInterface from "@/interfaces/productDataRes.interface";
import { debounce } from "@/lib/debounce";
import fetcher from "@/lib/fetcher";
import { ThunderboltOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Pagination, Result, Skeleton, Tag } from "antd";
import axios from "axios";
import { useMemo, useState } from "react";
import useSWR from "swr";

const PAGE_SIZE = 12;

interface AiResult {
  data: ProductsResponseInterface;
  summary: string;
}

const ProductExplorer = () => {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiResult | null>(null);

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

  const handleAiSearch = async (value: string) => {
    const query = value.trim();
    if (query.length < 2) return;

    try {
      setAiLoading(true);
      setAiError(null);
      const { data: result } = await axios.post("/api/ai/search", { query });
      setAiResult({
        data: {
          products: result.products,
          totalNoProduct: result.totalNoProduct ?? result.products.length,
        },
        summary: result.interpretation?.summary ?? "",
      });
    } catch (error) {
      const fallback = "AI search is unavailable right now. Try the normal search.";
      const msg = axios.isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setAiError(msg || fallback);
      setAiResult(null);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3">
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

        <div className="space-y-1.5">
          <Input.Search
            size="large"
            allowClear
            placeholder='AI search — try "wireless headphones under 5000" or "cheapest watch"'
            enterButton={
              <span className="inline-flex items-center gap-1.5">
                <ThunderboltOutlined /> Ask AI
              </span>
            }
            value={aiQuery}
            onChange={(event) => setAiQuery(event.target.value)}
            onSearch={handleAiSearch}
            loading={aiLoading}
            className="max-w-2xl"
            aria-label="AI product search"
          />
          <p className="text-xs text-slate-400">
            Describe what you need in plain English — AI understands the
            filters and searches the live catalog.
          </p>
          {aiError && (
            <div className="max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
              {aiError}
            </div>
          )}
        </div>
      </div>

      {aiResult ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <Tag
              color="purple"
              icon={<ThunderboltOutlined />}
              className="m-0! rounded-full!"
            >
              AI interpreted
            </Tag>
            <span>{aiResult.summary}</span>
            <Button
              size="small"
              type="link"
              onClick={() => {
                setAiResult(null);
                setAiQuery("");
              }}
            >
              Clear AI search
            </Button>
          </div>

          {aiResult.data.products.length > 0 ? (
            <>
              <p className="text-sm text-slate-500">
                {aiResult.data.totalNoProduct} product
                {aiResult.data.totalNoProduct === 1 ? "" : "s"} found
              </p>
              <Product data={aiResult.data} />
            </>
          ) : (
            <Empty description="AI found no matching products — try rephrasing." />
          )}
        </div>
      ) : error ? (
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