import { useSyncExternalStore } from 'react'

const MOBILE_QUERY = '(max-width: 640px)'
const mobileQuery = () => (
  typeof window === 'undefined' || typeof window.matchMedia !== 'function' ? null : window.matchMedia(MOBILE_QUERY)
)

function subscribe(onChange) {
  const query = mobileQuery()
  query?.addEventListener?.('change', onChange)
  return () => query?.removeEventListener?.('change', onChange)
}

// True on phone-sized screens. Server rendering (and the markup tests) always
// get the full desktop version.
export const useIsMobile = () => useSyncExternalStore(subscribe, () => Boolean(mobileQuery()?.matches), () => false)
