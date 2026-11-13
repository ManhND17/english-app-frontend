import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../components/common/Pagination'

export interface UsePaginationOptions {
  defaultSize?: number
  sizeOptions?: number[]
  /**
   * Keep `page` / `size` in the URL (`?page=3&size=20`) so Back and reload restore them. Only for a list that owns the
   * page's URL together with its filters; panels inside a detail page or tab must keep it local.
   */
  syncUrl?: boolean
}

type PageUpdate = number | ((current: number) => number)

function readUrlPage(params: URLSearchParams) {
  const value = Math.floor(Number(params.get('page')))
  return Number.isFinite(value) && value > 1 ? value - 1 : 0
}

/** Zero-based `page` and `size` for a paged list; changing the size returns to the first page. */
export function usePagination({ defaultSize = 10, sizeOptions = DEFAULT_PAGE_SIZE_OPTIONS, syncUrl = false }: UsePaginationOptions = {}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [local, setLocal] = useState({ page: 0, size: defaultSize })

  const urlSize = Number(searchParams.get('size'))
  const page = syncUrl ? readUrlPage(searchParams) : local.page
  const size = syncUrl ? (sizeOptions.includes(urlSize) ? urlSize : defaultSize) : local.size

  const setPage = useCallback((next: PageUpdate) => {
    if (!syncUrl) {
      setLocal(current => ({ ...current, page: typeof next === 'function' ? next(current.page) : next }))
      return
    }
    setSearchParams(current => {
      const value = typeof next === 'function' ? next(readUrlPage(current)) : next
      const params = new URLSearchParams(current)
      if (value > 0) params.set('page', String(value + 1))
      else params.delete('page')
      return params
    }, { replace: true })
  }, [syncUrl, setSearchParams])

  const setSize = useCallback((next: number) => {
    if (!syncUrl) {
      setLocal({ page: 0, size: next })
      return
    }
    setSearchParams(current => {
      const params = new URLSearchParams(current)
      params.delete('page')
      if (next !== defaultSize) params.set('size', String(next))
      else params.delete('size')
      return params
    }, { replace: true })
  }, [syncUrl, defaultSize, setSearchParams])

  /**
   * Change other URL params in the same navigation as the page reset. Two separate `setSearchParams` calls in one tick
   * do not queue (the second starts from the same snapshot and drops the first), so a filter change must go through here.
   */
  const updateParams = useCallback((change: (params: URLSearchParams) => void, { resetPage = true } = {}) => {
    setSearchParams(current => {
      const params = new URLSearchParams(current)
      change(params)
      if (resetPage) params.delete('page')
      return params
    }, { replace: true })
  }, [setSearchParams])

  return { page, size, setPage, setSize, searchParams, updateParams }
}
