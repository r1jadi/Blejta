import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import CartLoader from '../components/CartLoader'
import CartLink from '../components/CartLink'
import Logo from '../components/Logo'
import UserMenu from '../components/UserMenu'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Blejta', template: '%s | Blejta' },
  description: 'Blejta — your trusted local reseller in Kosovo.',
}

export const viewport: Viewport = {
  themeColor: '#dc2626',
}

const navLink =
  'text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors relative after:absolute after:-bottom-0.5 after:left-0 after:w-0 after:h-0.5 after:bg-primary-600 after:transition-all hover:after:w-full'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-card"
        >
          Skip to content
        </a>
        <div className="min-h-screen flex flex-col bg-gray-50">
          <header className="bg-white/90 backdrop-blur shadow-soft sticky top-0 z-50 border-b border-gray-100">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
              <Link href="/" className="flex items-center hover:opacity-80 transition-opacity" aria-label="Blejta home">
                <Logo />
              </Link>
              <nav className="flex items-center gap-6" aria-label="Main">
                <Link href="/products" className={navLink}>
                  Shop
                </Link>
                <CartLink className={navLink} />
                <UserMenu />
              </nav>
            </div>
          </header>

          <main id="main" className="flex-1 container mx-auto px-4 py-8">
            <CartLoader />
            {children}
          </main>

          <footer className="bg-linear-to-b from-gray-50 to-white border-t border-gray-200 mt-16">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                <div>
                  <h2 className="font-bold text-lg text-gray-900 mb-4">Blejta</h2>
                  <p className="text-sm text-gray-600">Your trusted local reseller for quality products in Kosovo.</p>
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 mb-4">Quick Links</h2>
                  <ul className="space-y-2 text-sm">
                    <li><Link href="/products" className="text-gray-600 hover:text-primary-600 transition-colors">Shop</Link></li>
                    <li><Link href="/cart" className="text-gray-600 hover:text-primary-600 transition-colors">Cart</Link></li>
                    <li><Link href="/orders" className="text-gray-600 hover:text-primary-600 transition-colors">My Orders</Link></li>
                  </ul>
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 mb-4">Contact</h2>
                  <p className="text-sm text-gray-600">We&apos;re here to help with your orders.</p>
                </div>
              </div>
              <div className="pt-8 border-t border-gray-200 text-center text-sm text-gray-500">
                © {new Date().getFullYear()} Blejta By Bleta🐝. All rights reserved.
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  )
}
