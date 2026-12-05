'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cx } from '@/components/ui'

const navItems = [
  { href: '/agent', label: 'Agent Chat' },
  { href: '/experiment-design', label: 'Experiment Design' },
  { href: '/analysis', label: 'Results Analysis' },
]

/** Flask with a rising trend line: the product mark, drawn in the system's ink + primary. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M12 4h8M13 4v8L5.6 24.4A2.4 2.4 0 0 0 7.7 28h16.6a2.4 2.4 0 0 0 2.1-3.6L19 12V4"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.5 25l5-6 3.5 3 6.5-8" fill="none" stroke="var(--color-primary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.5 13.5h3.4v3.4" fill="none" stroke="var(--color-primary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="sticky top-0 z-30 border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-ink">
          <LogoMark className="h-7 w-7" />
          <span className="hidden sm:inline">Growth Experiment Copilot</span>
        </Link>
        <div className="-mx-2 flex min-w-0 flex-1 gap-1 overflow-x-auto px-2">
          {navItems.map((item) => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'shrink-0 rounded-md px-3 py-1.5 text-[15px] font-semibold whitespace-nowrap transition-colors',
                  active ? 'border border-hairline bg-surface-card text-ink' : 'border border-transparent text-body hover:text-ink',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
