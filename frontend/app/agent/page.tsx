'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, sendAgentChat, type AgentIntent, type ChatMessage } from '@/lib/api'
import { titleFrom, useChatSessions } from '@/lib/useChatSessions'
import SessionList from '@/components/agent/SessionList'
import CopyButton from '@/components/CopyButton'
import Markdown from '@/components/Markdown'
import { Badge, Banner, Button, cx } from '@/components/ui'

const intentLabel: Record<AgentIntent, { label: string; tone: 'info' | 'positive' | 'negative' | 'note' }> = {
  experiment_design: { label: 'Experiment design', tone: 'info' },
  ab_test_analysis: { label: 'A/B test analysis', tone: 'positive' },
  causal_analysis: { label: 'Causal analysis', tone: 'note' },
  clarification_needed: { label: 'Needs more info', tone: 'negative' },
  general_conversation: { label: 'General', tone: 'info' },
}

const EXAMPLES = [
  'Design an A/B test for homepage recommendations, assuming a baseline conversion rate of 3%, a minimum detectable effect (MDE) of 20%, and expected daily traffic of 50,000 users',
  'Analyze: control 1000 users, 50 conversions; treatment 1000, 65 conversions',
  "Run a DiD analysis for the Black Friday email campaign assuming 50,000 users per group, where the treatment group's conversion rate increased from 4.0% pre to 7.5% post and the control group's conversion rate increased from 4.2% pre to 5.0% post.",
]

export default function AgentPage() {
  const { sessions, activeId, setActiveId, create, remove, rename, append, dropLast } = useChatSessions()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const active = sessions.find((s) => s.id === activeId)
  const messages = active?.messages

  const resizeInput = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [])

  useEffect(resizeInput, [input, resizeInput])

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [activeId])

  // Jump to the end when switching chats; scroll smoothly only when the user sends a message,
  // so a long assistant reply stays readable from its top.
  const prev = useRef<{ id: string | null; length: number }>({ id: null, length: 0 })
  useEffect(() => {
    const length = messages?.length ?? 0
    if (activeId !== prev.current.id) {
      endRef.current?.scrollIntoView({ behavior: 'auto' })
    } else if (length > prev.current.length && messages?.[length - 1]?.role === 'user') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
    prev.current = { id: activeId, length }
  }, [activeId, messages])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setError(null)

    const sessionId = activeId ?? create(titleFrom(text))
    const history: ChatMessage[] = [...(active?.messages ?? []).map(({ role, content }) => ({ role, content })), { role: 'user', content: text }]
    append(sessionId, { role: 'user', content: text, timestamp: new Date() })

    setLoading(true)
    try {
      const res = await sendAgentChat({ messages: history })
      append(sessionId, { role: 'assistant', content: res.reply, intent: res.detected_intent, timestamp: new Date() })
    } catch (err) {
      setError(errorMessage(err, 'Error sending message'))
      dropLast(sessionId)
    } finally {
      setLoading(false)
    }
  }

  const sidebar = (
    <SessionList
      sessions={sessions}
      activeId={activeId}
      onSelect={(id) => {
        setActiveId(id)
        setSidebarOpen(false)
      }}
      onCreate={() => {
        create()
        setError(null)
        setSidebarOpen(false)
      }}
      onRename={rename}
      onDelete={remove}
    />
  )

  return (
    <div className="mx-auto grid h-[calc(100dvh-57px)] max-w-[1280px] grid-rows-[minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden border-r border-hairline lg:block">{sidebar}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close chats" className="absolute inset-0 bg-ink/30" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-hairline bg-canvas pt-2">{sidebar}</aside>
        </div>
      )}

      <section className="flex min-h-0 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-3 border-b border-hairline-soft px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="-ml-2 rounded-md px-2 py-1 text-sm font-semibold text-ink hover:bg-surface-soft lg:hidden"
          >
            Chats
          </button>
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{active?.title ?? 'Agent Chat'}</h1>
          {active && <span className="text-[13px] text-mute">{active.messages.length} messages</span>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {!messages?.length ? (
              <div className="py-10">
                <h2 className="text-2xl font-bold tracking-[-0.6px]">What are you testing?</h2>
                <p className="mt-2 text-[15px]">
                  I can design an experiment, analyze A/B results or run a Difference-in-Differences analysis. Try one of these:
                </p>
                <div className="mt-6 grid gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setInput(ex)}
                      className="rounded-md border border-hairline bg-surface-card p-4 text-left text-[15px] leading-[1.6] text-body transition-colors hover:border-ink hover:text-ink"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] rounded-md bg-ink px-4 py-3 text-[15px] whitespace-pre-wrap text-on-dark">{m.content}</div>
                  </div>
                ) : (
                  <article key={i} className="rounded-md border border-hairline bg-surface-doc p-5">
                    {m.intent && !m.content.trim().startsWith('#') && (
                      <div className="mb-3">
                        <Badge tone={intentLabel[m.intent]?.tone}>{intentLabel[m.intent]?.label ?? m.intent}</Badge>
                      </div>
                    )}
                    <Markdown>{m.content}</Markdown>
                    <div className="mt-3 flex items-center gap-2 border-t border-hairline-soft pt-2 text-[13px] text-mute">
                      <span>{m.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                      <CopyButton text={m.content} />
                    </div>
                  </article>
                ),
              )
            )}

            {loading && (
              <p className="flex items-center gap-2 text-sm text-mute" aria-live="polite">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                Thinking…
              </p>
            )}
            {error && (
              <Banner tone="negative" title="Message not sent">
                {error}
              </Banner>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="shrink-0 border-t border-hairline bg-canvas px-4 py-3 sm:px-6"
        >
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Describe your experiment or paste results…  (Enter to send, Shift+Enter for a new line)"
              aria-label="Message"
              className={cx(
                'max-h-40 min-h-10 flex-1 resize-none rounded-md border border-hairline bg-surface-card px-3 py-2 text-base outline-none',
                'focus:border-2 focus:border-info focus:px-[11px] focus:py-[7px]',
              )}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              Send
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
