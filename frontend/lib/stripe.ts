import { loadStripe, type Stripe } from '@stripe/stripe-js'

let stripePromise: Promise<Stripe | null> | null = null

/** Lazily loads Stripe.js once. Returns null when no publishable key is configured. */
export function getStripe(): Promise<Stripe | null> | null {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  if (!key || key.includes('your_stripe')) return null
  stripePromise ??= loadStripe(key)
  return stripePromise
}
