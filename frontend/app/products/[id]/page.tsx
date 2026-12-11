import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AddToCartButton from '../../../components/AddToCartButton'
import ProductImageCarousel from '../../../components/ProductImageCarousel'
import { formatPrice } from '../../../lib/format'
import { getProduct } from '../../../lib/server-api'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id)
  if (!product) return { title: 'Product not found' }
  return {
    title: product.name,
    description: product.description ?? undefined,
    openGraph: { images: product.images.slice(0, 1) },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).id)
  if (!product) notFound()

  const images = Array.isArray(product.images) ? product.images.filter((img) => img?.trim()) : []

  return (
    <div className="max-w-6xl mx-auto">
      <Link href="/products" className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600 mb-6 transition-colors">
        ← Back to products
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        <ProductImageCarousel images={images} productName={product.name} />

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">{product.name}</h1>
            <div className="text-3xl font-bold text-primary-600 mb-6">{formatPrice(product.price)}</div>
          </div>

          {product.description && (
            <div className="prose max-w-none">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Description</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{product.description}</p>
            </div>
          )}

          <div className="pt-6 border-t border-gray-200">
            <AddToCartButton product={product} />
          </div>

          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <span className="text-green-600" aria-hidden="true">✓</span>
              <span>Secure checkout</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <span className="text-green-600" aria-hidden="true">✓</span>
              <span>Cash on delivery available</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
