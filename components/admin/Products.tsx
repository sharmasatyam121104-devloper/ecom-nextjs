"use client";

import ProductsResponseInterface from "@/interfaces/productDataRes.interface";
import clientCatchError from "@/lib/client-catch-error";
import { debounce } from "@/lib/debounce";
import fetcher from "@/lib/fetcher";
import { formatINR } from "@/lib/format";
import getPrice from "@/lib/priceCalculate";
import {
  ArrowRightOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  ShopOutlined,
  ThunderboltOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  Divider,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Result,
  Skeleton,
  Tag,
  Upload,
} from "antd";
import axios from "axios";
import Image from "next/image";
import { useMemo, useState } from "react";
import useSWR, { mutate } from "swr";

interface ProductFormValues {
  title: string;
  description: string;
  price: number;
  discount: number;
  quantity: number;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const Products = () => {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [productForm] = Form.useForm<ProductFormValues>();

  const onSearchChange = useMemo(
    () =>
      debounce((value: string) => {
        setSearch(value);
        setPage(1);
      }, 400),
    []
  );

  const key = `/api/product?page=${page}&limit=${limit}${
    search ? `&search=${encodeURIComponent(search)}` : ""
  }`;

  const { data, error, isLoading } = useSWR<ProductsResponseInterface>(
    key,
    fetcher
  );

  const products = data?.products ?? [];
  const total = data?.totalNoProduct ?? 0;

  const refresh = () => {
    mutate(key);
    mutate("/");
  };

  const handleClose = () => {
    setOpen(false);
    setEditId(null);
    setImageFile(null);
    productForm.resetFields();
  };

  const handleCreateProduct = async (values: ProductFormValues) => {
    try {
      if (!imageFile) {
        message.error("Please choose a product image");
        return;
      }
      setSaving(true);
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("description", values.description);
      formData.append("price", String(values.price));
      formData.append("discount", String(values.discount ?? 0));
      formData.append("quantity", String(values.quantity));
      formData.append("image", imageFile);

      await axios.post("/api/product", formData);
      message.success("Product added");
      handleClose();
      refresh();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProduct = async (values: ProductFormValues) => {
    try {
      setSaving(true);
      await axios.put(`/api/product/${editId}`, {
        title: values.title,
        description: values.description,
        price: values.price,
        discount: values.discount ?? 0,
        quantity: values.quantity,
      });
      message.success("Product updated");
      handleClose();
      refresh();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateDescription = async () => {
    const title = String(productForm.getFieldValue("title") ?? "").trim();
    if (title.length < 2) {
      message.warning("Enter a product name first");
      return;
    }

    try {
      setAiLoading(true);
      const { data } = await axios.post("/api/ai/description", {
        title,
        price: productForm.getFieldValue("price"),
        discount: productForm.getFieldValue("discount") ?? 0,
      });
      productForm.setFieldValue("description", data.description);
      message.success("Description generated — feel free to edit it");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      setBusyId(id);
      await axios.delete(`/api/product/${id}`);
      message.success("Product deleted");
      refresh();
    } catch (error) {
      clientCatchError(error);
    } finally {
      setBusyId(null);
    }
  };

  const handleEditProduct = (productId: string) => {
    const product = products.find((item) => item._id === productId);
    if (!product) return;
    setEditId(productId);
    setImageFile(null);
    setOpen(true);
    productForm.setFieldsValue({
      title: product.title,
      description: product.description,
      price: product.price,
      discount: product.discount ?? 0,
      quantity: product.quantity,
    });
  };

  const handleChangeImage = async (id: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = IMAGE_TYPES.join(",");

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!IMAGE_TYPES.includes(file.type)) {
        message.error("Use a JPG, PNG, WEBP or GIF image");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        message.error("Image must be 2 MB or smaller");
        return;
      }

      try {
        setBusyId(id);
        const formData = new FormData();
        formData.append("id", id);
        formData.append("image", file);
        await axios.put("/api/product/change-image", formData);
        message.success("Image updated");
        refresh();
      } catch (error) {
        clientCatchError(error);
      } finally {
        setBusyId(null);
      }
    };

    input.click();
  };

  if (error) {
    return (
      <Result
        status="error"
        title="Could not load products"
        subTitle={error.message}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Products
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage catalog, stock and discounts.
          </p>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <Input
            size="large"
            allowClear
            placeholder="Search products..."
            prefix={<SearchOutlined className="text-slate-400" />}
            onChange={(event) => onSearchChange(event.target.value.trim())}
            className="sm:w-72!"
          />
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => setOpen(true)}
            className="shrink-0"
          >
            Add product
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-slate-200 p-4"
            >
              <Skeleton.Image active className="h-40! w-full!" />
              <Skeleton active paragraph={{ rows: 2 }} className="mt-4" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <Empty
          description={
            search ? `No products match “${search}”` : "No products yet"
          }
        >
          {!search && (
            <Button type="primary" onClick={() => setOpen(true)}>
              Add your first product
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((item) => {
              const finalPrice = getPrice(item.price, item.discount || 0);
              const outOfStock = item.quantity <= 0;

              return (
                <Card
                  key={item._id}
                  className="group overflow-hidden rounded-2xl! border-slate-200! shadow-sm!"
                  styles={{ body: { padding: 14 } }}
                  cover={
                    <button
                      type="button"
                      title="Click to change image"
                      onClick={() => handleChangeImage(item._id)}
                      className="relative block h-44 w-full overflow-hidden bg-slate-100"
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover"
                      />
                      {item.discount ? (
                        <span className="absolute left-2 top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          {item.discount}% OFF
                        </span>
                      ) : null}
                      <span className="absolute inset-x-0 bottom-0 bg-slate-900/60 py-1 text-center text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                        {busyId === item._id
                          ? "Uploading..."
                          : "Click to change image"}
                      </span>
                    </button>
                  }
                >
                  <h3 className="line-clamp-1 text-sm font-semibold capitalize text-slate-900">
                    {item.title}
                  </h3>

                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-bold text-indigo-600">
                      {formatINR(finalPrice)}
                    </span>
                    {item.discount ? (
                      <span className="text-xs text-slate-400 line-through">
                        {formatINR(item.price)}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-2">
                    {outOfStock ? (
                      <Tag color="red" className="rounded-full!">
                        Out of stock
                      </Tag>
                    ) : (
                      <Tag color="cyan" className="rounded-full!">
                        {item.quantity} in stock
                      </Tag>
                    )}
                  </div>

                  <Divider className="my-3! border-slate-100!" />

                  <div className="flex items-center justify-between">
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleEditProduct(item._id)}
                    >
                      Edit
                    </Button>
                    <Popconfirm
                      title="Delete this product?"
                      description="This cannot be undone."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteProduct(item._id)}
                    >
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        loading={busyId === item._id}
                      >
                        Delete
                      </Button>
                    </Popconfirm>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing {products.length} of {total} products
            </p>
            <Pagination
              current={page}
              total={total}
              pageSize={limit}
              showSizeChanger
              pageSizeOptions={[8, 12, 16, 24]}
              onChange={(nextPage, nextLimit) => {
                setPage(nextPage);
                setLimit(nextLimit);
              }}
            />
          </div>
        </>
      )}

      <Modal
        open={open}
        width={680}
        centered
        footer={null}
        onCancel={handleClose}
        maskClosable={false}
        destroyOnHidden
        title={
          <span className="text-lg font-semibold">
            {editId ? "Edit product" : "Add a new product"}
          </span>
        }
      >
        <Divider className="my-4! border-slate-100!" />

        <Form
          form={productForm}
          layout="vertical"
          onFinish={editId ? handleSaveProduct : handleCreateProduct}
          requiredMark={false}
        >
          <Form.Item
            label="Product name"
            name="title"
            rules={[{ required: true, message: "Product name is required" }]}
          >
            <Input size="large" placeholder="e.g. Wireless headphones" />
          </Form.Item>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-3">
            <Form.Item
              label="Price (₹)"
              name="price"
              rules={[{ required: true, message: "Price is required" }]}
            >
              <InputNumber
                size="large"
                min={0}
                precision={2}
                placeholder="999"
                className="w-full!"
              />
            </Form.Item>

            <Form.Item
              label="Discount (%)"
              name="discount"
              initialValue={0}
              rules={[{ required: true, message: "Discount is required" }]}
            >
              <InputNumber
                size="large"
                min={0}
                max={100}
                placeholder="20"
                className="w-full!"
              />
            </Form.Item>

            <Form.Item
              label="Quantity"
              name="quantity"
              rules={[{ required: true, message: "Quantity is required" }]}
            >
              <InputNumber
                size="large"
                min={0}
                placeholder="25"
                className="w-full!"
              />
            </Form.Item>
          </div>

          <Form.Item
            label={
              <div className="flex w-full items-center justify-between gap-2">
                <span>Description</span>
                <Button
                  size="small"
                  type="text"
                  icon={<ThunderboltOutlined />}
                  loading={aiLoading}
                  onClick={(event) => {
                    event.preventDefault();
                    handleGenerateDescription();
                  }}
                  className="text-indigo-600!"
                >
                  Write with AI
                </Button>
              </div>
            }
            name="description"
            rules={[{ required: true, message: "Description is required" }]}
            className="[&_.ant-form-item-label]:flex-1! [&_.ant-form-item-label>label]:w-full!"
          >
            <Input.TextArea
              rows={4}
              placeholder="What makes this product great? Or click “Write with AI”."
            />
          </Form.Item>

          {!editId && (
            <Form.Item
              label="Product image"
              required
              extra="JPG, PNG, WEBP or GIF · max 2 MB"
            >
              <Upload
                accept={IMAGE_TYPES.join(",")}
                maxCount={1}
                beforeUpload={(file) => {
                  if (!IMAGE_TYPES.includes(file.type)) {
                    message.error("Use a JPG, PNG, WEBP or GIF image");
                    return Upload.LIST_IGNORE;
                  }
                  if (file.size > MAX_IMAGE_BYTES) {
                    message.error("Image must be 2 MB or smaller");
                    return Upload.LIST_IGNORE;
                  }
                  setImageFile(file);
                  return false;
                }}
                onRemove={() => {
                  setImageFile(null);
                }}
                fileList={
                  imageFile
                    ? [
                        {
                          uid: "-1",
                          name: imageFile.name,
                          status: "done" as const,
                        },
                      ]
                    : []
                }
              >
                <Button icon={<UploadOutlined />} size="large">
                  Choose image
                </Button>
              </Upload>
            </Form.Item>
          )}

          <div className="mt-2 flex justify-end gap-3">
            <Button size="large" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              size="large"
              type="primary"
              htmlType="submit"
              loading={saving}
              icon={editId ? <ShopOutlined /> : <ArrowRightOutlined />}
            >
              {editId ? "Save changes" : "Add product"}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default Products;