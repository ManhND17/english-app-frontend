export type PageItem = number | 'gap-start' | 'gap-end'

/**
 * Zero-based page numbers to render, with gaps collapsed: `[0, 'gap-start', 3, 4, 5, 'gap-end', 19]`.
 * The window keeps the first and last page visible and always has the same length, so the control does not jump while paging.
 */
export function getPageItems(page: number, totalPages: number, siblings = 1): PageItem[] {
  const windowSize = siblings * 2 + 5
  if (totalPages <= windowSize) return Array.from({ length: totalPages }, (_, index) => index)

  const last = totalPages - 1
  const edgeCount = siblings * 2 + 3
  if (page < edgeCount - 1) {
    return [...Array.from({ length: edgeCount }, (_, index) => index), 'gap-end', last]
  }
  if (page > last - (edgeCount - 1)) {
    return [0, 'gap-start', ...Array.from({ length: edgeCount }, (_, index) => last - edgeCount + 1 + index)]
  }
  return [
    0,
    'gap-start',
    ...Array.from({ length: siblings * 2 + 1 }, (_, index) => page - siblings + index),
    'gap-end',
    last,
  ]
}
