'use client'

import { useState } from 'react'
import type { ChatSession } from '@/lib/useChatSessions'
import { Button, cx } from '@/components/ui'

export default function SessionList({
  sessions,
  activeId,
  onSelect,
  onCreate,
  onRename,
  onDelete,
}: {
  sessions: ChatSession[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
}) {
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null)

  const save = () => {
    if (editing?.title.trim()) onRename(editing.id, editing.title.trim())
    setEditing(null)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3">
        <Button variant="secondary" className="w-full" onClick={onCreate}>
          + New chat
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {sessions.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-mute">No chats yet</p>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className={cx(
                'group flex items-center gap-1 rounded-md border px-2 py-1.5',
                activeId === s.id ? 'border-hairline bg-surface-card' : 'border-transparent hover:bg-surface-soft',
              )}
            >
              {editing?.id === s.id ? (
                <input
                  autoFocus
                  value={editing.title}
                  aria-label="Chat title"
                  onChange={(e) => setEditing({ id: s.id, title: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') save()
                    if (e.key === 'Escape') setEditing(null)
                  }}
                  onBlur={save}
                  className="h-8 min-w-0 flex-1 rounded-sm border-2 border-info bg-surface-card px-2 text-sm outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onSelect(s.id)}
                  className={cx('min-w-0 flex-1 truncate py-1 text-left text-sm', activeId === s.id ? 'font-medium text-ink' : 'text-body')}
                >
                  {s.title}
                </button>
              )}
              {editing?.id !== s.id && (
                <button
                  type="button"
                  onClick={() => setEditing({ id: s.id, title: s.title })}
                  className="rounded-sm px-1.5 py-1 text-[13px] text-mute opacity-0 group-hover:opacity-100 hover:bg-hairline-soft hover:text-ink focus:opacity-100"
                >
                  Rename
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditing(null)
                  onDelete(s.id)
                }}
                aria-label={`Delete ${s.title}`}
                className="rounded-sm px-1.5 py-1 text-[13px] text-mute opacity-0 group-hover:opacity-100 hover:bg-negative-soft hover:text-negative focus:opacity-100"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
