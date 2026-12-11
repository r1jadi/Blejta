import type { Metadata } from 'next'
import ProductGrid from '../../components/ProductGrid'
import { getProducts } from '../../lib/server-api'

export const metadata: Metadata = { title: 'Shop' }

export default async function ProductsPage() {
  const products = await getProducts()

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Shop All Products</h1>
        <p className="text-gray-600">Browse our complete collection</p>
      </div>
      <ProductGrid products={products} />
    </div>
  )
}
