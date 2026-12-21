import type { z } from 'zod'

import { getStoredToken } from '@/lib/token-storage'
import { ApiError, parseApiError } from './errors'

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? ''
export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, '')

export type QueryPrimitive = string | number | boolean | null | undefined
export type QueryValue = QueryPrimitive | QueryPrimitive[]
export type QueryParams = Record<string, QueryValue>

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export interface RequestOptions {
  method?: HttpMethod
  query?: QueryParams
  body?: unknown
  /** Overrides the bearer token from storage. Pass `null` for anonymous requests. */
  token?: string | null
  signal?: AbortSignal
  headers?: HeadersInit
}

/** Caller-controllable options for endpoint helpers. */
export type ApiCallOptions = Pick<RequestOptions, 'token' | 'signal' | 'headers'>

export function buildQueryString(query?: QueryParams): string {
  if (!query) return ''

  const params = new URLSearchParams()
  for (const [key, rawValue] of Object.entries(query)) {
    const values = Array.isArray(rawValue) ? rawValue : [rawValue]
    for (const value of values) {
      if (value === undefined || value === null || value === '') continue
      params.append(key, String(value))
    }
  }

  const serialized = params.toString()
  return serialized ? `?${serialized}` : ''
}

export async function apiRequest<Schema extends z.ZodType>(
  schema: Schema,
  path: string,
  options: RequestOptions = {},
): Promise<z.output<Schema>> {
  const { method = 'GET', query, body, token, signal, headers } = options

  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json')

  const authToken = token === undefined ? getStoredToken() : token
  if (authToken) requestHeaders.set('Authorization', `Bearer ${authToken}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}${buildQueryString(query)}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError({
      message: 'Could not reach Twiggy. Check your connection and try again.',
      code: 'network_error',
      status: 0,
      cause: error,
    })
  }

  const payload = await readResponseBody(response)
  if (!response.ok) throw parseApiError(response, payload)

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    throw new ApiError({
      message: 'Twiggy returned an unexpected response.',
      code: 'invalid_response',
      status: response.status,
      payload,
      cause: parsed.error,
    })
  }

  return parsed.data
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}
