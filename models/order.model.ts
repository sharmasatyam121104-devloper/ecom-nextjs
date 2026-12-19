import mongoose, { Schema, model, models, type Model } from "mongoose";
import UserModel from "./user.models";
import ProductModel from "./product.model";
import { generateOrderId } from "@/lib/generateOrderId";

export type OrderStatus =
  | "processing"
  | "dispatched"
  | "returned"
  | "delivered"
  | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed";

export interface OrderItem {
  productId: mongoose.Types.ObjectId;
  title: string;
  image: string;
  price: number;
  discount: number;
  quantity: number;
}

export interface OrderModelInterface extends mongoose.Document {
  userOrderId: string;
  userId: mongoose.Types.ObjectId;
  items: OrderItem[];
  grossTotal: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  paymentId?: string;
  // Legacy fields kept so older orders still render in the UI.
  productIds?: mongoose.Types.ObjectId[];
  prices?: number[];
  discounts?: number[];
  quantity?: number[];
}

const orderItemSchema = new Schema<OrderItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: ProductModel,
      required: true,
    },
    title: { type: String, required: true },
    image: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderModelInterface>(
  {
    userOrderId: { type: String },
    userId: {
      type: Schema.Types.ObjectId,
      ref: UserModel,
      required: true,
      index: true,
    },
    items: { type: [orderItemSchema], default: [] },
    grossTotal: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      default: "processing",
      enum: ["processing", "dispatched", "returned", "delivered", "cancelled"],
    },
    paymentStatus: {
      type: String,
      default: "pending",
      enum: ["pending", "paid", "failed"],
    },
    razorpayOrderId: { type: String, index: true },
    paymentId: { type: String },
    productIds: { type: [Schema.Types.ObjectId], ref: ProductModel, default: undefined },
    prices: { type: [Number], default: undefined },
    discounts: { type: [Number], default: undefined },
    quantity: { type: [Number], default: undefined },
  },
  { timestamps: true }
);

orderSchema.pre("save", function () {
  if (!this.userOrderId) {
    this.userOrderId = generateOrderId();
  }
});

const OrderModel: Model<OrderModelInterface> =
  (models.Order as Model<OrderModelInterface> | undefined) ??
  model<OrderModelInterface>("Order", orderSchema);

export default OrderModel;