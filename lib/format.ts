const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

export function formatINR(amount: number | null | undefined): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "₹0";
  return inr.format(amount);
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}