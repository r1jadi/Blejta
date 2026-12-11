import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto text-center py-20">
      <p className="text-6xl font-bold text-primary-600 mb-4">404</p>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Page not found</h1>
      <p className="text-gray-600 mb-8">The page or product you are looking for doesn&apos;t exist or was removed.</p>
      <Link
        href="/products"
        className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
      >
        Browse products
      </Link>
    </div>
  )
}
