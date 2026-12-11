import ProductGrid from '../components/ProductGrid'
import { getProducts } from '../lib/server-api'

export default async function Home() {
  const products = await getProducts()

  return (
    <div className="max-w-7xl mx-auto">
      <section className="text-center mb-12 py-12 px-4">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
          Welcome to <span className="text-primary-600">Blejta</span>
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Discover quality products at great prices. Your trusted local reseller in Kosovo.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Featured Products</h2>
        <ProductGrid products={products.slice(0, 8)} />
      </section>
    </div>
  )
}
