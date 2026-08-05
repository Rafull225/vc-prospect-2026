import clsx from 'clsx'

export const FieldLabel = ({
  children, className,
}: { children: React.ReactNode; className?: string }) => (
  <p className={clsx('text-xs text-slate-500 font-medium uppercase tracking-wider', className)}>
    {children}
  </p>
)

export const Panel = ({
  children, className,
}: { children: React.ReactNode; className?: string }) => (
  <div className={clsx('p-3 rounded-lg bg-slate-800/50 border border-slate-700/40', className)}>
    {children}
  </div>
)

export const IconList = ({
  items, icon,
}: { items: string[]; icon: React.ReactNode }) => (
  <ul className="space-y-2">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
        {icon}
        {item}
      </li>
    ))}
  </ul>
)

export const ToolbarButton = ({
  onClick, children, variant = 'default',
}: {
  onClick: () => void
  children: React.ReactNode
  variant?: 'default' | 'accent'
}) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      'px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors',
      variant === 'accent'
        ? 'bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-semibold border border-brand-500/30'
        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium',
    )}
  >
    {children}
  </button>
)
