/** Whether the user asked the OS for less motion; for effects driven by JavaScript (canvas, decoding text). */
export const prefersReducedMotion = (): boolean => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}
