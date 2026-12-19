"use client";

import clientCatchError from "@/lib/client-catch-error";
import {
  EnvironmentOutlined,
  GlobalOutlined,
  HomeOutlined,
  PhoneOutlined,
  PushpinOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { App, Button, Card, Form, Input, Skeleton } from "antd";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export interface HandleAddressInterface {
  mobile: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

const Settings = () => {
  const { message } = App.useApp();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form] = Form.useForm<HandleAddressInterface>();
  const [address, setAddress] = useState<HandleAddressInterface | null>(null);

  useEffect(() => {
    const fetchAddress = async () => {
      try {
        const { data } = await axios.get("/api/user/profile");
        setAddress(data.address ?? null);
        if (data.address) form.setFieldsValue(data.address);
      } catch (error) {
        clientCatchError(error);
      } finally {
        setFetching(false);
      }
    };

    fetchAddress();
  }, [form]);

  const handleSaveAddress = async (values: HandleAddressInterface) => {
    try {
      setLoading(true);
      const { data } = await axios.put("/api/user/profile", values);
      setAddress(data.address);
      form.setFieldsValue(data.address);

      const callbackUrl = new URLSearchParams(window.location.search).get(
        "callbackUrl"
      );
      if (
        callbackUrl &&
        callbackUrl.startsWith("/") &&
        !callbackUrl.startsWith("//")
      ) {
        message.success("Address saved — returning to checkout");
        router.push(callbackUrl);
        return;
      }

      message.success("Delivery address saved");
    } catch (error) {
      clientCatchError(error);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <Skeleton active paragraph={{ rows: 6 }} />;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="rounded-2xl! border-slate-200!">
        <h2 className="text-lg font-semibold text-slate-900">
          Delivery address
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Required before you can place an order.
        </p>

        <Form
          form={form}
          layout="vertical"
          className="mt-6"
          onFinish={handleSaveAddress}
          requiredMark={false}
        >
          <Form.Item
            name="mobile"
            label="Mobile number"
            rules={[
              { required: true, message: "Mobile number is required" },
              {
                pattern: /^[0-9]{10}$/,
                message: "Enter a valid 10-digit number",
              },
            ]}
          >
            <Input prefix={<PhoneOutlined />} placeholder="9876543210" />
          </Form.Item>

          <Form.Item
            name="street"
            label="Street / House no."
            rules={[{ required: true, message: "Street address is required" }]}
          >
            <Input prefix={<HomeOutlined />} placeholder="House no., street" />
          </Form.Item>

          <Form.Item
            name="area"
            label="Area"
            rules={[{ required: true, message: "Area is required" }]}
          >
            <Input placeholder="Locality / area" />
          </Form.Item>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="city"
              label="City"
              rules={[{ required: true, message: "City is required" }]}
            >
              <Input prefix={<EnvironmentOutlined />} placeholder="City" />
            </Form.Item>

            <Form.Item
              name="state"
              label="State"
              rules={[{ required: true, message: "State is required" }]}
            >
              <Input prefix={<GlobalOutlined />} placeholder="State" />
            </Form.Item>
          </div>

          <Form.Item
            name="pincode"
            label="Pincode"
            rules={[
              { required: true, message: "Pincode is required" },
              { pattern: /^[0-9]{6}$/, message: "Enter a valid 6-digit pincode" },
            ]}
          >
            <Input prefix={<PushpinOutlined />} placeholder="6-digit pincode" />
          </Form.Item>

          <Button
            loading={loading}
            type="primary"
            htmlType="submit"
            block
            icon={<SaveOutlined />}
          >
            Save address
          </Button>
        </Form>
      </Card>

      <Card className="rounded-2xl! border-slate-200! bg-slate-50!">
        <h2 className="text-lg font-semibold text-slate-900">Saved address</h2>

        {address?.pincode ? (
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <p className="flex items-start gap-3">
              <PhoneOutlined className="mt-1 text-slate-400" />
              {address.mobile}
            </p>
            <p className="flex items-start gap-3">
              <HomeOutlined className="mt-1 text-slate-400" />
              {address.street}, {address.area}
            </p>
            <p className="flex items-start gap-3">
              <EnvironmentOutlined className="mt-1 text-slate-400" />
              {address.city}, {address.state} — {address.pincode}
            </p>
            <p className="rounded-lg bg-white px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">
              This address is used for all deliveries at checkout.
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            No address saved yet. Fill in the form to add one — checkout will
            use it automatically.
          </p>
        )}
      </Card>
    </div>
  );
};

export default Settings;