import { API_BASE_URL } from '@/api/http'
import { ApiError, parseApiError } from '@/api/errors'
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

export async function streamChat(
  payload: ChatStreamRequest,
  onEvent: (event: ChatStreamEvent) => void,
  options: { signal?: AbortSignal; token?: string | null } = {},
): Promise<void> {
  const headers = new Headers({
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
  })

  const authToken = options.token === undefined ? getStoredToken() : options.token
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/chat/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: options.signal,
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

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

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
}
