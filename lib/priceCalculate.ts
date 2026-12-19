export const clampDiscount = (discount: number | undefined) =>
  Math.min(Math.max(discount ?? 0, 0), 100);

const getPrice = (price: number, discount = 0) => {
  const clamped = clampDiscount(discount);
  return Math.round((price - (price * clamped) / 100) * 100) / 100;
};

export default getPrice;