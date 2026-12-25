import { API_BASE_URL } from '@/api/http'
import { ApiError, parseApiError } from '@/api/errors'
import type { OrderPreview } from '@/api/schemas/commerce'
import { getStoredToken } from '@/lib/token-storage'

export interface ChatDecision {
  type: 'approve' | 'reject' | 'edit'
  edited_action?: Record<string, unknown>
  message?: string
}

export interface ChatStreamRequest {
  message?: string
  thread_id?: string | null
  decisions?: ChatDecision[]
}

export interface ChatActionRequest {
  name?: string
  args?: Record<string, unknown>
  description?: string
}

export interface ChatReviewConfig {
  action_name?: string
  allowed_decisions?: Array<'approve' | 'reject' | 'edit'>
}

export interface ChatInterruptPayload {
  action_requests?: ChatActionRequest[]
  review_configs?: ChatReviewConfig[]
  value?: string
}

export type ChatStreamEvent =
  | { event: 'meta'; data: { thread_id: string } }
  | { event: 'token'; data: { text: string } }
  | {
      event: 'tool_start'
      data: { id: string; name: string; args: Record<string, unknown> }
    }
  | {
      event: 'tool_end'
      data: {
        id: string
        name: string
        detail: string
        ok: boolean
        duration_ms: number | null
      }
    }
  | { event: 'interrupt'; data: { interrupts: ChatInterruptPayload[] } }
  | { event: 'preview'; data: { preview: OrderPreview } }
  | { event: 'done'; data: { thread_id: string } }
  | { event: 'error'; data: { message: string } }

function parseSseFrame(rawFrame: string): ChatStreamEvent | null {
  const lines = rawFrame.split(/\r?\n/)
  let eventName = 'message'
  const dataLines: string[] = []

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart())
    }
  }

  if (dataLines.length === 0) return null
  const rawData = dataLines.join('\n')
  try {
    const parsed = JSON.parse(rawData) as unknown
    return { event: eventName, data: parsed } as ChatStreamEvent
  } catch {
    return null
  }
}

const STREAM_IDLE_TIMEOUT_MS = 45_000

export async function streamChat(
  payload: ChatStreamRequest,
  onEvent: (event: ChatStreamEvent) => void,
  options: { signal?: AbortSignal; token?: string | null; idleTimeoutMs?: number } = {},
): Promise<void> {
  const headers = new Headers({
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
  })

  const authToken = options.token === undefined ? getStoredToken() : options.token
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`)

  const idleTimeoutMs = options.idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS
  const controller = new AbortController()
  let timedOut = false
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  const resetIdleTimer = () => {
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, idleTimeoutMs)
  }
  const abortFromCaller = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) controller.abort()
    else options.signal.addEventListener('abort', abortFromCaller, { once: true })
  }
  resetIdleTimer()

  const timeoutError = (cause: unknown) =>
    new ApiError({
      message: 'Connection to Twiggy timed out. Please try again.',
      code: 'stream_timeout',
      status: 0,
      cause,
    })

  try {
    let response: Response
    try {
      response = await fetch(`${API_BASE_URL}/api/chat/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
    } catch (error) {
      if (timedOut) throw timeoutError(error)
      if (error instanceof DOMException && error.name === 'AbortError') throw error
      throw new ApiError({
        message: 'Could not reach Twiggy. Check your connection and try again.',
        code: 'network_error',
        status: 0,
        cause: error,
      })
    }

    if (!response.ok) {
      const text = await response.text()
      let body: unknown = text
      try {
        body = text ? JSON.parse(text) : undefined
      } catch {
        body = text
      }
      throw parseApiError(response, body)
    }

    if (!response.body) {
      throw new ApiError({
        message: 'Streaming is not supported by this browser response.',
        code: 'stream_unavailable',
        status: response.status,
      })
    }

    resetIdleTimer()
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      let chunk: ReadableStreamReadResult<Uint8Array>
      try {
        chunk = await reader.read()
      } catch (error) {
        if (timedOut) throw timeoutError(error)
        throw error
      }
      const { done, value } = chunk
      if (done) break
      resetIdleTimer()

      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split(/\r?\n\r?\n/)
      buffer = frames.pop() ?? ''

      for (const frame of frames) {
        const parsed = parseSseFrame(frame)
        if (parsed) onEvent(parsed)
      }
    }

    const tail = buffer + decoder.decode()
    if (tail.trim()) {
      const parsed = parseSseFrame(tail)
      if (parsed) onEvent(parsed)
    }
  } finally {
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    options.signal?.removeEventListener('abort', abortFromCaller)
  }
}
