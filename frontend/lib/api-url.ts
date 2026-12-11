const DEFAULT_API_URL = 'http://localhost:7058'

/**
 * Base URL of the backend API.
 * - Browser: NEXT_PUBLIC_API_URL (inlined at build time).
 * - Server rendering: API_URL_SERVER when the server reaches the API at a different address
 *   (e.g. http://backend:7058 inside Docker); otherwise the same public URL (Vercel, local dev).
 */
export function getApiUrl(): string {
  const publicUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
  if (typeof window === 'undefined') {
    return process.env.API_URL_SERVER || publicUrl
  }
  return publicUrl
}
