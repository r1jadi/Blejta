'use client'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '../lib/auth-store'

interface AuthGuardProps {
  children: React.ReactNode
  requireAdmin?: boolean
}

/**
 * Client-side gate for pages that need a signed-in user. This is a UX convenience only:
 * the API enforces authentication and roles on every request.
 */
export default function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const isHydrated = useAuthStore((s) => s.isHydrated)

  const signedIn = !!user && !!token
  const allowed = signedIn && (!requireAdmin || user.role === 'admin')

  useEffect(() => {
    if (!isHydrated) return
    if (!signedIn) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (!allowed) router.replace('/')
  }, [isHydrated, signedIn, allowed, pathname, router])

  if (!isHydrated || !allowed) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center" role="status" aria-live="polite">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4" />
          <p className="text-gray-600">Loading…</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
