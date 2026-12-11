/** Only allow same-site relative paths (blocks open redirects like ?next=//evil.com). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null
  if (next.startsWith('/login') || next.startsWith('/signup')) return null
  return next
}
