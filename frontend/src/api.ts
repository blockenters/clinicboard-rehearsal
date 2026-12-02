// 백엔드를 부르는 곳. 화면은 이 파일을 거쳐서만 서버와 이야기한다.
import type { ErrorResponse } from '@clinicboard/contracts'
import { useEffect, useState } from 'react'

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const error = (data as ErrorResponse | null)?.error
    throw new ApiError(res.status, error?.code ?? 'UNKNOWN', error?.message ?? '')
  }
  return data as T
}

export const get = <T>(path: string) => call<T>('GET', path)
export const post = <T>(path: string, body: unknown = {}) => call<T>('POST', path, body)

/** 화면이 뜰 때 자료를 받아 온다. path가 null이면 받지 않는다. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) {
      setData(null)
      return
    }
    let alive = true
    get<T>(path)
      .then((d) => {
        if (!alive) return
        setData(d)
        setError(null)
      })
      .catch((e: ApiError) => {
        if (alive) setError(e)
      })
    return () => {
      alive = false
    }
  }, [path, tick])

  return { data, error, reload: () => setTick((t) => t + 1) }
}
