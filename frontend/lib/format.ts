/** 12.5 -> "12.50 €" (the format used throughout the shop) */
export const formatPrice = (value: number | null | undefined) => `${(value ?? 0).toFixed(2)} €`
