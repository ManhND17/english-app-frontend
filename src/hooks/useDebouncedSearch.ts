import { useEffect, useRef } from 'react'

/** Delay between the last keystroke and the search request, shared by every search box. */
export const SEARCH_DEBOUNCE_MS = 500

/**
 * Calls `apply` with the trimmed input once the user has stopped typing for `delay` ms.
 * Put related state updates (e.g. reset page + set keyword) in `apply` so they batch into one request.
 * The initial value is not re-applied on mount.
 */
export function useDebouncedSearch(input: string, apply: (value: string) => void, delay: number = SEARCH_DEBOUNCE_MS) {
  const applyRef = useRef(apply)
  applyRef.current = apply
  const mountedRef = useRef(false)

  useEffect(() => {
    if (!mountedRef.current) { mountedRef.current = true; return }
    const timer = window.setTimeout(() => applyRef.current(input.trim()), delay)
    return () => window.clearTimeout(timer)
  }, [input, delay])
}
