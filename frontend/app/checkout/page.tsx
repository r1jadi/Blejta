'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import useCart from '../../lib/store'
import API, { getErrorMessage } from '../../lib/api'
import { getStripe } from '../../lib/stripe'
import { formatPrice } from '../../lib/format'
import type { Order, PaymentMethod } from '../../lib/types'
import AuthGuard from '../../components/AuthGuard'

const stripePromise = getStripe()

const inputClass =
  'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-hidden transition-all'

function Spinner({ label }: { label: string }) {
  return (
    <span className="flex items-center justify-center">
      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      {label}
    </span>
  )
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
      {message}
    </div>
  )
}

function CardPaymentForm({ order }: { order: Order }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const clear = useCart((s) => s.clear)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setLoading(true)
    setError(null)

    const { error: submitError } = await elements.submit()
    if (submitError) {
      setError(submitError.message ?? 'Please check your card details')
      setLoading(false)
      return
    }

    // Cards that need 3-D Secure redirect to return_url; the success page finishes up there.
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/order-success/${order.id}` },
      redirect: 'if_required',
    })

    if (confirmError) {
      setError(confirmError.message ?? 'Payment failed')
      setLoading(false)
      return
    }

    if (paymentIntent?.status === 'succeeded' || paymentIntent?.status === 'processing') {
      await API.post('/payments/confirm', { paymentIntentId: paymentIntent.id }).catch(() => {
        // The Stripe webhook will still mark the order as paid.
      })
      await clear()
      router.push(`/order-success/${order.id}`)
    } else {
      setError('We could not confirm your payment. Please check your order status.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      {error && <ErrorBox message={error} />}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? <Spinner label="Processing payment…" /> : `Pay ${formatPrice(order.total)}`}
      </button>
    </form>
  )
}

function CheckoutContent() {
  const items = useCart((s) => s.items)
  const clear = useCart((s) => s.clear)
  const router = useRouter()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(stripePromise ? 'card' : 'cash_on_delivery')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Card flow: order is created first, then paid. Keep it so going "back" doesn't create duplicates.
  const [order, setOrder] = useState<Order | null>(null)
  const [orderKey, setOrderKey] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [step, setStep] = useState<'info' | 'payment'>('info')

  const lines = useMemo(
    () =>
      items.map((i) => ({
        productId: i.product.id,
        qty: i.qty,
        ...(i.variant && { variant: i.variant }),
        ...(i.color && { color: i.color }),
        ...(i.footSize && { footSize: i.footSize }),
      })),
    [items],
  )
  // Estimate only; the server computes the real total from current prices.
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const currentKey = JSON.stringify({ lines, name, phone, address })

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError('Please fill in all delivery fields.')
      return
    }

    setLoading(true)
    try {
      let current = order
      if (!current || orderKey !== currentKey || current.paymentMethod !== paymentMethod) {
        const res = await API.post<Order>('/orders', { items: lines, name, phone, address, paymentMethod })
        current = res.data
        setOrder(current)
        setOrderKey(currentKey)
        setClientSecret(null)
      }

      if (paymentMethod === 'cash_on_delivery') {
        await clear()
        router.push(`/order-success/${current.id}`)
        return
      }

      const intent = await API.post<{ clientSecret: string }>('/payments/create-intent', { orderId: current.id })
      setClientSecret(intent.data.clientSecret)
      setStep('payment')
    } catch (err) {
      setError(getErrorMessage(err, 'We could not place your order. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <div className="text-6xl mb-4" aria-hidden="true">🛒</div>
        <p className="text-gray-600 text-lg mb-4">Your cart is empty.</p>
        <Link
          href="/products"
          className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  const methodOption = (value: PaymentMethod, icon: string, title: string, hint: string, disabled = false) => (
    <label
      className={`flex items-center p-4 border-2 rounded-lg transition-all ${
        disabled
          ? 'opacity-50 cursor-not-allowed border-gray-200'
          : paymentMethod === value
            ? 'border-primary-600 bg-primary-50 cursor-pointer'
            : 'border-gray-300 hover:border-gray-400 cursor-pointer'
      }`}
    >
      <input
        type="radio"
        name="paymentMethod"
        value={value}
        checked={paymentMethod === value}
        disabled={disabled}
        onChange={() => setPaymentMethod(value)}
        className="w-5 h-5 text-primary-600 focus:ring-primary-500"
      />
      <div className="ml-4 flex items-center gap-2">
        <span className="text-2xl" aria-hidden="true">{icon}</span>
        <div>
          <p className="font-semibold text-gray-900">{title}</p>
          <p className="text-sm text-gray-600">{hint}</p>
        </div>
      </div>
    </label>
  )

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {step === 'info' ? (
            <form onSubmit={placeOrder} className="space-y-6" noValidate>
              <div className="bg-white rounded-xl shadow-card p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Delivery Information</h2>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                    <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" className={inputClass} required maxLength={100} />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                    <input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+383 44 123 456" className={inputClass} required maxLength={30} />
                  </div>
                  <div>
                    <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">Delivery Address</label>
                    <textarea id="address" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address, City, Postal code" className={`${inputClass} resize-none`} rows={4} required maxLength={500} />
                  </div>
                </div>
              </div>

              <fieldset className="bg-white rounded-xl shadow-card p-6">
                <legend className="sr-only">Payment method</legend>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Method</h2>
                <div className="space-y-3">
                  {methodOption(
                    'card',
                    '💳',
                    'Credit/Debit Card',
                    stripePromise ? 'Pay securely online with your card' : 'Card payments are not available right now',
                    !stripePromise,
                  )}
                  {methodOption('cash_on_delivery', '💵', 'Cash on Delivery', 'Pay with cash when you receive your order')}
                </div>
              </fieldset>

              {error && <ErrorBox message={error} />}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Spinner label="Processing…" /> : paymentMethod === 'cash_on_delivery' ? 'Place Order' : 'Continue to Payment'}
              </button>
            </form>
          ) : (
            <div className="bg-white rounded-xl shadow-card p-6 mb-6">
              <button
                type="button"
                onClick={() => setStep('info')}
                className="text-primary-600 hover:text-primary-700 mb-4 flex items-center gap-2"
              >
                ← Back to delivery information
              </button>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Payment Details</h2>
              {clientSecret && stripePromise && order && (
                <Elements stripe={stripePromise} options={{ clientSecret }}>
                  <CardPaymentForm order={order} />
                </Elements>
              )}
            </div>
          )}
        </div>

        <aside className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-card p-6 sticky top-24">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
            <ul className="space-y-2 mb-6">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-2 text-sm text-gray-600">
                  <span>{i.product.name} × {i.qty}</span>
                  <span>{formatPrice(i.qty * i.product.price)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatPrice(order?.subtotal ?? subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span>{order ? formatPrice(order.shippingCost) : 'Calculated at order'}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total</span>
                <span className="text-primary-600">{formatPrice(order?.total ?? subtotal)}</span>
              </div>
            </div>
            {paymentMethod === 'cash_on_delivery' && step === 'info' && (
              <p className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                <span className="font-semibold">Cash on Delivery:</span> you pay in cash when you receive your order.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <AuthGuard>
      <CheckoutContent />
    </AuthGuard>
  )
}
