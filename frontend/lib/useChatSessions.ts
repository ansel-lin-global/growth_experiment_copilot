'use client'

import { useCallback, useEffect, useState } from 'react'
import type { AgentIntent } from '@/lib/api'

export interface DisplayMessage {
  role: 'user' | 'assistant'
  content: string
  intent?: AgentIntent
  timestamp: Date
}

export interface ChatSession {
  id: string
  title: string
  messages: DisplayMessage[]
  createdAt: Date
  updatedAt: Date
}

const STORAGE_KEY = 'growth-experiment-agent-sessions'

type Stored = Omit<ChatSession, 'createdAt' | 'updatedAt' | 'messages'> & {
  createdAt: string
  updatedAt: string
  messages: (Omit<DisplayMessage, 'timestamp'> & { timestamp: string })[]
}

function load(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return (JSON.parse(raw) as Stored[]).map((s) => ({
      ...s,
      createdAt: new Date(s.createdAt),
      updatedAt: new Date(s.updatedAt),
      messages: s.messages.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })),
    }))
  } catch {
    return []
  }
}

export const titleFrom = (text: string) => text.slice(0, 30) + (text.length > 30 ? '…' : '')

/** Chat sessions persisted to this browser's localStorage. */
export function useChatSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const restored = load()
    // Hydrate from localStorage after mount (not available during SSR)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessions(restored)
    setActiveId(restored[0]?.id ?? null)
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      if (sessions.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage unavailable (private mode, quota): chats still work for this tab
    }
  }, [sessions, loaded])

  const create = useCallback((title = 'New chat') => {
    const now = new Date()
    const session: ChatSession = { id: now.getTime().toString(), title, messages: [], createdAt: now, updatedAt: now }
    setSessions((prev) => [session, ...prev])
    setActiveId(session.id)
    return session.id
  }, [])

  const remove = useCallback((id: string) => {
    setSessions((prev) => {
      const rest = prev.filter((s) => s.id !== id)
      setActiveId((current) => (current === id ? (rest[0]?.id ?? null) : current))
      return rest
    })
  }, [])

  const rename = useCallback((id: string, title: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)))
  }, [])

  const append = useCallback((id: string, message: DisplayMessage) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              title: s.messages.length === 0 && message.role === 'user' ? titleFrom(message.content) : s.title,
              messages: [...s.messages, message],
              updatedAt: new Date(),
            }
          : s,
      ),
    )
  }, [])

  const dropLast = useCallback((id: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, messages: s.messages.slice(0, -1) } : s)))
  }, [])

  return { sessions, activeId, setActiveId, create, remove, rename, append, dropLast }
}
