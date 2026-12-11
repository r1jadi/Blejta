'use client'
import Link from 'next/link'
import { useHydrated } from '../../lib/use-hydrated'
import useCart from '../../lib/store'
import { formatPrice } from '../../lib/format'

const variantLabel = { size: 'Size', model: 'Model', color: 'Color', footSize: 'Foot Size (EU)' } as const

export default function CartPage() {
  const items = useCart((s) => s.items)
  const remove = useCart((s) => s.remove)
  const setQty = useCart((s) => s.setQty)
  const clear = useCart((s) => s.clear)

  // The cart is restored from localStorage on the client; avoid a server/client mismatch.
  const mounted = useHydrated()

  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)

  if (!mounted) return null

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-xl">
          <div className="text-6xl mb-4" aria-hidden="true">🛒</div>
          <p className="text-gray-600 text-lg mb-4">Your cart is empty.</p>
          <Link
            href="/products"
            className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <ul className="lg:col-span-2 space-y-4">
            {items.map((i) => (
              <li key={i.id} className="flex flex-wrap sm:flex-nowrap items-center gap-4 bg-white p-4 rounded-xl shadow-card">
                <img
                  src={i.product.images?.[0] || '/placeholder.svg'}
                  alt=""
                  className="w-24 h-24 object-cover rounded-lg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${i.product.id}`} className="font-semibold text-gray-900 hover:text-primary-600">
                    {i.product.name}
                  </Link>
                  <div className="text-sm text-gray-500 mt-1 space-y-0.5">
                    {i.variant && (
                      <div>
                        {variantLabel[i.variant.type]}: <span className="font-medium">{i.variant.value}</span>
                      </div>
                    )}
                    {i.color && (
                      <div>
                        Color: <span className="font-medium">{i.color}</span>
                      </div>
                    )}
                    {i.footSize && (
                      <div>
                        Foot Size (EU): <span className="font-medium">{i.footSize}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{formatPrice(i.product.price)} each</div>
                </div>

                <div className="flex items-center border border-gray-300 rounded-lg" role="group" aria-label={`Quantity of ${i.product.name}`}>
                  <button
                    type="button"
                    onClick={() => setQty(i.id, i.qty - 1)}
                    className="px-3 py-1.5 text-gray-700 hover:bg-gray-100 rounded-l-lg"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-10 text-center tabular-nums" aria-live="polite">{i.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(i.id, i.qty + 1)}
                    disabled={i.qty >= 99}
                    className="px-3 py-1.5 text-gray-700 hover:bg-gray-100 rounded-r-lg disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <div className="w-24 text-right font-semibold text-gray-900 tabular-nums">
                  {formatPrice(i.qty * i.product.price)}
                </div>

                <button
                  type="button"
                  onClick={() => remove(i.id)}
                  className="px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors font-medium"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <aside className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-card p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>At checkout</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="block w-full text-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium mb-3"
              >
                Proceed to Checkout
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Remove all items from your cart?')) clear()
                }}
                className="w-full px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Clear Cart
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
