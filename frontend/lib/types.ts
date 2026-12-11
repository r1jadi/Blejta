export type ProductType = 'CLOTHING' | 'PHONE_CASE' | 'GENERIC'

export interface Product {
  id: number
  name: string
  description: string | null
  price: number
  images: string[]
  productType: ProductType
  availableSizes: string[] | null
  availableModels: string[] | null
  availableColors: string[] | null
  requiresFootSize: boolean
  availableFootSizes: string[] | null
  createdAt: string
  updatedAt: string
}

export type Variant = { type: 'size' | 'model' | 'color' | 'footSize'; value: string }

export interface OrderItem {
  productId: number
  name: string
  price: number
  qty: number
  image?: string | null
  variant?: Variant
  color?: string
  footSize?: string
}

export type PaymentMethod = 'card' | 'cash_on_delivery'

export interface Order {
  id: number
  userId: number | null
  items: OrderItem[]
  name: string
  address: string
  phone: string
  subtotal: number | null
  shippingCost: number | null
  total: number | null
  status: string
  paymentMethod: PaymentMethod
  paymentStatus: string
  paymentIntentId: string | null
  createdAt: string
  updatedAt: string
}
