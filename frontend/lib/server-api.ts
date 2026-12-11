import 'server-only'
import { connection } from 'next/server'
import { getApiUrl } from './api-url'
import type { Product } from './types'

/** Server Component data fetching. Always fresh: prices and stock change from the admin panel. */
async function get<T>(path: string): Promise<T | null> {
  // Render at request time, never at build time (the API isn't reachable during `next build`).
  // Must stay outside the try/catch so Next can see it.
  await connection()
  try {
    const res = await fetch(`${getApiUrl()}${path}`, { cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch (error) {
    console.error(`API request failed: ${path}`, error)
    return null
  }
}

export async function getProducts(): Promise<Product[]> {
  return (await get<Product[]>('/products')) ?? []
}

export function getProduct(id: string): Promise<Product | null> {
  if (!/^\d+$/.test(id)) return Promise.resolve(null)
  return get<Product>(`/products/${id}`)
}
