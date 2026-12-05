'use client'

import { useState } from 'react'
import { cx } from '@/components/ui'

export default function CopyButton({ text, className }: { text: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2000)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cx(
        'inline-flex h-8 items-center rounded-md px-2 text-[13px] font-medium text-mute transition-colors hover:bg-surface-soft hover:text-ink',
        className,
      )}
    >
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}
    </button>
  )
}
