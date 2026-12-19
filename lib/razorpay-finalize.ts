import CartModel from "@/models/cart.model";
import OrderModel, { type OrderModelInterface } from "@/models/order.model";
import PaymentModel from "@/models/payment.model";
import ProductModel from "@/models/product.model";

interface PaymentDetails {
  paymentId: string;
  currency?: string;
  status?: string;
  method?: string;
  tax?: number;
  fee?: number;
}

// Marks the order paid, records the payment, reduces stock and clears the
// purchased items from the cart. Idempotent: Razorpay may deliver the same
// payment twice (webhook retries + client-side verification).
export async function finalizeOrderPayment(
  order: OrderModelInterface,
  payment: PaymentDetails
): Promise<void> {
  if (order.paymentStatus === "paid") return;

  order.paymentStatus = "paid";
  order.paymentId = payment.paymentId;
  await order.save();

  await PaymentModel.updateOne(
    { paymentId: payment.paymentId },
    {
      $setOnInsert: {
        userId: order.userId,
        orderId: order._id,
        paymentId: payment.paymentId,
        amount: order.grossTotal,
        currency: payment.currency ?? "INR",
        status: payment.status ?? "captured",
        method: payment.method ?? "",
        tax: payment.tax ?? 0,
        fee: payment.fee ?? 0,
        vendor: "razorpay",
      },
    },
    { upsert: true }
  );

  const purchasedItems = Array.isArray(order.items) ? order.items : [];

  // Reduce stock atomically, clamped at zero. Mongoose 9 requires the
  // explicit updatePipeline flag for aggregation-pipeline updates.
  await Promise.all(
    purchasedItems.map((item) =>
      ProductModel.updateOne(
        { _id: item.productId },
        [
          {
            $set: {
              quantity: {
                $max: [0, { $subtract: ["$quantity", item.quantity] }],
              },
            },
          },
        ],
        { updatePipeline: true }
      )
    )
  );

  await CartModel.deleteMany({
    userId: order.userId,
    productId: { $in: purchasedItems.map((item) => item.productId) },
  });
}