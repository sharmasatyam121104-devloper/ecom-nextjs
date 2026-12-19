import mongoose, { Schema, model, models, type Model } from "mongoose";
import UserModel from "./user.models";
import ProductModel from "./product.model";

export interface CartModelInterface extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  qauantity: number;
}

const cartSchema = new Schema<CartModelInterface>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: UserModel,
      required: true,
      index: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: ProductModel,
      required: true,
    },
    qauantity: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  { timestamps: true }
);

cartSchema.index({ userId: 1, productId: 1 }, { unique: true });

const CartModel: Model<CartModelInterface> =
  (models.Cart as Model<CartModelInterface> | undefined) ??
  model<CartModelInterface>("Cart", cartSchema);

export default CartModel;