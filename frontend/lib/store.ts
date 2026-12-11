import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import API from './api'
import { useAuthStore } from './auth-store'
import type { Product, Variant } from './types'

export type CartItem = {
  id: string
  product: Product
  qty: number
  variant?: Variant
  color?: string
  footSize?: string
}

type StoredLine = { productId: number; qty: number; variant?: Variant; color?: string; footSize?: string }

const MAX_QTY = 99

/** One cart line per product + chosen options. */
function lineId(productId: number, variant?: Variant, color?: string, footSize?: string): string {
  return [
    productId,
    variant && `${variant.type}-${variant.value}`,
    color && `color-${color}`,
    footSize && `footSize-${footSize}`,
  ]
    .filter(Boolean)
    .join('-')
}

const toLine = (i: CartItem): StoredLine => ({
  productId: i.product.id,
  qty: i.qty,
  ...(i.variant && { variant: i.variant }),
  ...(i.color && { color: i.color }),
  ...(i.footSize && { footSize: i.footSize }),
})

type State = {
  items: CartItem[]
  /** Account the persisted items belong to; null = added while signed out. */
  ownerId: number | null
  isLoading: boolean
  add: (product: Product, qty?: number, variant?: Variant, color?: string, footSize?: string) => Promise<void>
  setQty: (id: string, qty: number) => Promise<void>
  remove: (id: string) => Promise<void>
  clear: () => Promise<void>
  /** On logout: forget the cart locally, keep it on the server for next login. */
  clearFrontendOnly: () => void
  loadFromBackend: () => Promise<void>
  syncToBackend: () => Promise<void>
}

const canSync = () => {
  const { user, token } = useAuthStore.getState()
  return !!token && user?.role === 'user'
}

const useCart = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      ownerId: null,
      isLoading: false,

      loadFromBackend: async () => {
        const { user } = useAuthStore.getState()
        if (!canSync() || !user) return

        set({ isLoading: true })
        try {
          const [cartRes, productsRes] = await Promise.all([API.get('/cart'), API.get<Product[]>('/products')])
          const products = new Map(productsRes.data.map((p) => [p.id, p]))
          const serverLines: StoredLine[] = Array.isArray(cartRes.data.items) ? cartRes.data.items : []

          // Lines added while signed out are merged into the account's cart.
          const { items: local, ownerId } = get()
          const guestLines = ownerId === null ? local.map(toLine) : []

          const merged = new Map<string, CartItem>()
          for (const line of [...serverLines, ...guestLines]) {
            const product = products.get(line.productId)
            if (!product) continue // product was deleted
            const id = lineId(product.id, line.variant, line.color, line.footSize)
            const existing = merged.get(id)
            merged.set(id, {
              id,
              product, // always use fresh product data (price may have changed)
              qty: Math.min(MAX_QTY, (existing?.qty ?? 0) + line.qty),
              variant: line.variant,
              color: line.color,
              footSize: line.footSize,
            })
          }

          set({ items: [...merged.values()], ownerId: user.id, isLoading: false })
          if (guestLines.length > 0) await get().syncToBackend()
        } catch (error) {
          console.error('Failed to load cart:', error)
          set({ isLoading: false })
        }
      },

      syncToBackend: async () => {
        if (!canSync()) return
        try {
          await API.put('/cart', { items: get().items.map(toLine) })
        } catch (error) {
          console.error('Failed to sync cart:', error)
        }
      },

      add: async (product, qty = 1, variant, color, footSize) => {
        const id = lineId(product.id, variant, color, footSize)
        set((state) => {
          const exists = state.items.some((i) => i.id === id)
          return {
            items: exists
              ? state.items.map((i) => (i.id === id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i))
              : [...state.items, { id, product, qty: Math.min(MAX_QTY, qty), variant, color, footSize }],
          }
        })
        await get().syncToBackend()
      },

      setQty: async (id, qty) => {
        if (qty < 1) return get().remove(id)
        set((state) => ({ items: state.items.map((i) => (i.id === id ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)) }))
        await get().syncToBackend()
      },

      remove: async (id) => {
        set((state) => ({ items: state.items.filter((i) => i.id !== id) }))
        await get().syncToBackend()
      },

      clear: async () => {
        set({ items: [] })
        if (canSync()) {
          try {
            await API.post('/cart/clear')
          } catch (error) {
            console.error('Failed to clear cart on server:', error)
          }
        }
      },

      clearFrontendOnly: () => set({ items: [], ownerId: null }),
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items, ownerId: s.ownerId }),
    },
  ),
)

export default useCart
