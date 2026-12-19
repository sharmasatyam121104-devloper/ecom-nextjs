import mongoose, { Schema, model, models, type Model } from "mongoose";
import OrderModel from "./order.model";
import UserModel from "./user.models";

export interface PaymentModelInterface extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  orderId: mongoose.Types.ObjectId;
  paymentId: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  tax?: number;
  fee?: number;
  vendor: "razorpay" | "stripe";
}

const paymentSchema = new Schema<PaymentModelInterface>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: UserModel,
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: OrderModel,
      required: true,
    },
    // Unique so webhook retries can never create duplicate payment records.
    paymentId: {
      type: String,
      required: true,
      unique: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, required: true },
    method: { type: String, default: "" },
    tax: { type: Number, default: 0 },
    fee: { type: Number, default: 0 },
    vendor: {
      type: String,
      default: "razorpay",
      enum: ["razorpay", "stripe"],
    },
  },
  { timestamps: true }
);

const PaymentModel: Model<PaymentModelInterface> =
  (models.Payment as Model<PaymentModelInterface> | undefined) ??
  model<PaymentModelInterface>("Payment", paymentSchema);

export default PaymentModel;