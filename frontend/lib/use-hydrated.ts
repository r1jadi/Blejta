import { useSyncExternalStore } from 'react'

const noopSubscribe = () => () => {}

/**
 * false during server render and hydration, true afterwards. Use it to delay UI that depends on
 * localStorage (like the cart) so the server and client HTML match.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}
