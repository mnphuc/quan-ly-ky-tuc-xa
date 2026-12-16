import { useSearchParams } from 'react-router'

export const ALL = 'ALL'

export function useSearchParamFilter(key: string, allowed: readonly string[]) {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get(key)
  const value = raw && allowed.includes(raw) ? raw : ALL

  const setValue = (next: string) => {
    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params)
        if (next === ALL) updated.delete(key)
        else updated.set(key, next)
        return updated
      },
      { replace: true },
    )
  }

  return [value, setValue] as const
}
