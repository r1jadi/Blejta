'use client'
import Link from 'next/link'
import { useHydrated } from '../lib/use-hydrated'
import useCart from '../lib/store'

/** Header cart link with a live item count. */
export default function CartLink({ className }: { className?: string }) {
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0))
  // The cart comes from localStorage, so only show the badge after hydration to avoid a mismatch.
  const mounted = useHydrated()

  return (
    <Link href="/cart" className={`${className ?? ''} inline-flex items-center gap-1.5`}>
      Cart
      {mounted && count > 0 && (
        <span
          className="min-w-5 h-5 px-1.5 rounded-full bg-primary-600 text-white text-xs font-semibold inline-flex items-center justify-center"
          aria-label={`${count} items in cart`}
        >
          {count}
        </span>
      )}
    </Link>
  )
}
