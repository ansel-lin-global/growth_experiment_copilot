import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')

type ButtonVariant = 'primary' | 'secondary' | 'tertiary'

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-pressed active:bg-primary-active',
  secondary: 'bg-surface-soft text-ink hover:bg-hairline-soft',
  tertiary: 'bg-transparent text-ink hover:bg-surface-soft px-3',
}

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      className={cx(
        'inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold transition-colors',
        'disabled:cursor-not-allowed disabled:bg-surface-soft disabled:text-ash',
        buttonStyles[variant],
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-md border border-hairline bg-surface-card', className)}>{children}</div>
}

export function CardHeader({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hairline-soft px-6 py-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {aside}
    </div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase text-mute">{children}</p>
}

export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-2xl font-bold tracking-[-0.6px] sm:text-3xl">{title}</h1>
      <p className="mt-1 max-w-2xl text-[15px]">{description}</p>
    </header>
  )
}

const inputClass =
  'h-9 w-full rounded-md border border-hairline bg-surface-card px-3 text-base outline-none transition-colors focus:border-2 focus:border-info focus:px-[11px]'

export function Field({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-sm font-medium text-charcoal">{label}</span>
      <input className={cx(inputClass, props.type === 'number' && 'tabular font-mono text-[15px]')} {...props} />
      {hint && <span className="mt-1 block text-[13px] text-mute">{hint}</span>}
    </label>
  )
}

export function SelectField({
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-charcoal">{label}</span>
      <select className={inputClass} {...props}>
        {children}
      </select>
    </label>
  )
}

type Tone = 'info' | 'positive' | 'negative' | 'note'

const toneStyles: Record<Tone, string> = {
  info: 'bg-info-soft',
  positive: 'bg-positive-soft',
  negative: 'bg-negative-soft',
  note: 'bg-note-soft',
}

export function Banner({ tone, title, children }: { tone: Tone; title: string; children: ReactNode }) {
  return (
    <div role={tone === 'negative' ? 'alert' : undefined} className={cx('rounded-md px-5 py-4 text-ink', toneStyles[tone])}>
      <p className="font-semibold">{title}</p>
      <div className="mt-1 text-[15px] text-charcoal">{children}</div>
    </div>
  )
}

export function Badge({ children, tone = 'info' }: { children: ReactNode; tone?: Tone }) {
  const colors: Record<Tone, string> = {
    info: 'bg-info-soft text-[#1d4ed8]',
    positive: 'bg-positive-soft text-positive',
    negative: 'bg-negative-soft text-negative',
    note: 'bg-note-soft text-note',
  }
  return <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold uppercase', colors[tone])}>{children}</span>
}

export function PillTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; disabled?: boolean; badge?: string }[]
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            'inline-flex h-9 items-center gap-2 rounded-full px-[14px] text-[13px] font-medium transition-colors',
            value === o.value ? 'bg-ink text-on-dark' : 'text-body hover:bg-surface-soft',
            o.disabled && 'cursor-not-allowed text-ash hover:bg-transparent',
          )}
        >
          {o.label}
          {o.badge && <Badge>{o.badge}</Badge>}
        </button>
      ))}
    </div>
  )
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'positive' | 'negative' }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] font-medium text-mute">{label}</p>
      <p
        className={cx(
          'tabular truncate font-mono text-xl font-medium text-ink',
          tone === 'positive' && 'text-positive',
          tone === 'negative' && 'text-negative',
        )}
      >
        {value}
      </p>
    </div>
  )
}

export { cx }
