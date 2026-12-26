import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  streamChat,
  type ChatDecision,
  type ChatInterruptPayload,
  type ChatStreamEvent,
} from '@/api/endpoints/chat'
import { ApiError } from '@/api/errors'
import type { OrderPreview } from '@/api/schemas/commerce'
import { getStoredToken } from '@/lib/token-storage'
import { useAuthStore } from './auth-store'
import { useCartStore } from './cart-store'
import { useUiStore } from './ui-store'

export interface GenieToolCall {
  id: string
  name: string
  summary: string
  detail: string
  duration: string
  done: boolean
  ok: boolean
}

export interface GenieMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  toolCalls?: GenieToolCall[]
  interrupts?: ChatInterruptPayload[]
  interruptResolved?: boolean
  preview?: OrderPreview | null
  previewResolved?: boolean
  error?: string
  streaming?: boolean
}

interface GenieState {
  messages: GenieMessage[]
  threadId: string | null
  isThinking: boolean
  sendPrompt: (prompt: string) => Promise<void>
  refreshPreview: (messageId: string) => Promise<void>
  respondToInterrupt: (
    messageId: string,
    decisions: ChatDecision[],
  ) => Promise<void>
  resetChat: () => void
}

let messageCounter = 0
let activeController: AbortController | null = null

function nextMessageId(prefix: 'u' | 'a') {
  messageCounter += 1
  return `${prefix}-${Date.now()}-${messageCounter}`
}

function formatArgsSummary(args: Record<string, unknown>): string {
  const entries = Object.entries(args)
  if (entries.length === 0) return 'no arguments'
  return entries
    .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ')
}

const cartMutatingTools = new Set(['add_to_cart', 'place_order', 'cancel_order'])

async function runStreamTurn(
  assistantId: string,
  payload: Parameters<typeof streamChat>[0],
  set: (fn: (state: GenieState) => Partial<GenieState>) => void,
  get: () => GenieState,
) {
  if (activeController) activeController.abort()
  const controller = new AbortController()
  activeController = controller

  const updateAssistant = (updater: (msg: GenieMessage) => GenieMessage) => {
    set((state) => ({
      messages: state.messages.map((msg) => (msg.id === assistantId ? updater(msg) : msg)),
    }))
  }

  const handleEvent = (event: ChatStreamEvent) => {
    switch (event.event) {
      case 'meta':
        set(() => ({ threadId: event.data.thread_id }))
        break

      case 'token':
        updateAssistant((msg) => ({
          ...msg,
          text: msg.text + event.data.text,
        }))
        break

      case 'tool_start':
        updateAssistant((msg) => {
          const calls = msg.toolCalls ?? []
          const summary = formatArgsSummary(event.data.args)
          const existing = calls.findIndex((call) => call.id === event.data.id)
          const nextCall: GenieToolCall = {
            id: event.data.id,
            name: event.data.name,
            summary,
            detail: summary,
            duration: '…',
            done: false,
            ok: true,
          }
          if (existing >= 0) {
            const copy = [...calls]
            copy[existing] = nextCall
            return { ...msg, toolCalls: copy }
          }
          return { ...msg, toolCalls: [...calls, nextCall] }
        })
        break

      case 'tool_end':
        updateAssistant((msg) => {
          const calls = msg.toolCalls ?? []
          const duration =
            typeof event.data.duration_ms === 'number' ? `${event.data.duration_ms}ms` : 'done'
          const index = calls.findIndex((call) => call.id === event.data.id)
          if (index >= 0) {
            const copy = [...calls]
            copy[index] = {
              ...copy[index],
              detail: event.data.detail || copy[index].detail,
              duration,
              done: true,
              ok: event.data.ok,
            }
            return { ...msg, toolCalls: copy }
          }
          return {
            ...msg,
            toolCalls: [
              ...calls,
              {
                id: event.data.id,
                name: event.data.name,
                summary: event.data.detail,
                detail: event.data.detail,
                duration,
                done: true,
                ok: event.data.ok,
              },
            ],
          }
        })
        if (event.data.ok && cartMutatingTools.has(event.data.name)) {
          const cart = useCartStore.getState()
          void cart.fetchCart()
          if (event.data.name === 'place_order' || event.data.name === 'cancel_order') {
            void cart.fetchOrders()
            if (event.data.name === 'place_order') {
              set((state) => ({
                messages: state.messages.map((msg) =>
                  msg.preview ? { ...msg, previewResolved: true } : msg,
                ),
              }))
            }
          }
        }
        break

      case 'interrupt':
        updateAssistant((msg) => ({
          ...msg,
          interrupts: event.data.interrupts,
          interruptResolved: false,
        }))
        break

      case 'preview':
        updateAssistant((msg) => ({
          ...msg,
          preview: event.data.preview,
          previewResolved: false,
        }))
        break

      case 'done':
        set(() => ({ threadId: event.data.thread_id }))
        break

      case 'error':
        updateAssistant((msg) => ({
          ...msg,
          error: event.data.message,
          text: msg.text || event.data.message,
        }))
        useUiStore.getState().showToast(event.data.message)
        break
    }
  }

  try {
    await streamChat(payload, handleEvent, { signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    if (error instanceof ApiError && error.status === 401) {
      useAuthStore.getState().signOut('expired')
      return
    }
    const message =
      error instanceof ApiError
        ? error.message
        : 'Could not stream Genie response. Please try again.'
    updateAssistant((msg) => ({
      ...msg,
      error: message,
      text: msg.text || message,
    }))
    useUiStore.getState().showToast(message)
  } finally {
    if (activeController === controller) {
      activeController = null
    }
    if (get().messages.some((msg) => msg.id === assistantId)) {
      updateAssistant((msg) => ({ ...msg, streaming: false }))
    }
    set(() => ({ isThinking: false }))
  }
}

export const useGenieStore = create<GenieState>()(
  persist(
    (set, get) => ({
      messages: [],
      threadId: null,
      isThinking: false,

      sendPrompt: async (rawPrompt) => {
        const prompt = rawPrompt.trim()
        if (!prompt || get().isThinking) return
        if (get().messages.some((msg) => Boolean(msg.interrupts?.length) && !msg.interruptResolved)) {
          return
        }

        if (!getStoredToken()) {
          const assistantId = nextMessageId('a')
          set((state) => ({
            messages: [
              ...state.messages,
              { id: nextMessageId('u'), role: 'user', text: prompt },
              {
                id: assistantId,
                role: 'assistant',
                text: 'Please sign in first so Genie can access your cart, profile, and orders.',
                error: 'Authentication required',
              },
            ],
          }))
          return
        }

        const userMessage: GenieMessage = { id: nextMessageId('u'), role: 'user', text: prompt }
        const assistantId = nextMessageId('a')
        const assistantMessage: GenieMessage = {
          id: assistantId,
          role: 'assistant',
          text: '',
          toolCalls: [],
          streaming: true,
        }

        set((state) => ({
          messages: [
            ...state.messages.map((msg) =>
              msg.preview ? { ...msg, previewResolved: true } : msg,
            ),
            userMessage,
            assistantMessage,
          ],
          isThinking: true,
        }))

        await runStreamTurn(
          assistantId,
          {
            message: prompt,
            thread_id: get().threadId,
          },
          set,
          get,
        )
      },

      refreshPreview: async (messageId) => {
        if (get().isThinking) return
        const threadId = get().threadId
        if (!threadId) return

        const assistantId = nextMessageId('a')
        const assistantMessage: GenieMessage = {
          id: assistantId,
          role: 'assistant',
          text: '',
          toolCalls: [],
          streaming: true,
        }

        set((state) => ({
          messages: [
            ...state.messages.map((msg) =>
              msg.id === messageId || msg.preview
                ? { ...msg, previewResolved: true }
                : msg,
            ),
            assistantMessage,
          ],
          isThinking: true,
        }))

        await runStreamTurn(
          assistantId,
          {
            message: 'Show order preview',
            thread_id: threadId,
          },
          set,
          get,
        )
      },

      respondToInterrupt: async (messageId, decisions) => {
        if (get().isThinking) return
        const threadId = get().threadId
        if (!threadId || decisions.length === 0) return

        const assistantId = nextMessageId('a')
        const assistantMessage: GenieMessage = {
          id: assistantId,
          role: 'assistant',
          text: '',
          toolCalls: [],
          streaming: true,
        }

        set((state) => ({
          messages: [
            ...state.messages.map((msg) =>
              msg.id === messageId ? { ...msg, interruptResolved: true } : msg,
            ),
            assistantMessage,
          ],
          isThinking: true,
        }))

        await runStreamTurn(
          assistantId,
          {
            thread_id: threadId,
            decisions,
          },
          set,
          get,
        )
      },

      resetChat: () => {
        if (activeController) {
          activeController.abort()
          activeController = null
        }
        set({ messages: [], threadId: null, isThinking: false })
      },
    }),
    {
      name: 'twiggy-genie-chat',
      partialize: (state) => ({
        threadId: state.threadId,
        messages: state.messages.map((message) => ({
          ...message,
          streaming: false,
        })),
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<
          Pick<GenieState, 'threadId' | 'messages'>
        >
        const messages = Array.isArray(saved.messages)
          ? saved.messages
              .filter((message): message is GenieMessage =>
                Boolean(message) && typeof message === 'object',
              )
              .map((message) => ({
                ...message,
                streaming: false,
                toolCalls: message.toolCalls?.map((call) =>
                  call.done
                    ? call
                    : {
                        ...call,
                        done: true,
                        ok: false,
                        duration: call.duration === '…' ? '—' : call.duration,
                        detail: call.detail || 'Interrupted when you left the page',
                      },
                ),
              }))
          : []
        return {
          ...current,
          threadId: typeof saved.threadId === 'string' ? saved.threadId : null,
          messages,
        }
      },
    },
  ),
)
