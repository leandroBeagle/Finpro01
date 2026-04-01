import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export function KPICard({ title, value, subtitle, trend, trendValue, icon: Icon, color, delay = 0 }) {
  const trendColor = trend === 'up' ? '#00D68F' : trend === 'down' ? '#FF4757' : 'var(--text-muted)'
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus

  return (
    <div
      className="glass-card p-5 flex flex-col gap-3 animate-slide-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {title}
        </span>
        {Icon && (
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: color ? `${color}15` : 'var(--surface-2)' }}
          >
            <Icon size={18} style={{ color: color || 'var(--text-secondary)' }} />
          </div>
        )}
      </div>
      <p className="text-2xl font-bold number-display" style={{ color: 'var(--text-primary)' }}>
        {value}
      </p>
      {(subtitle || trendValue) && (
        <div className="flex items-center gap-2">
          {trendValue && (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{
                color: trendColor,
                background: trend === 'up' ? 'rgba(0,214,143,0.1)' : trend === 'down' ? 'rgba(255,71,87,0.1)' : 'var(--surface-2)',
              }}
            >
              <TrendIcon size={12} />
              {trendValue}
            </span>
          )}
          {subtitle && (
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</span>
          )}
        </div>
      )}
    </div>
  )
}

export function StatusBadge({ status }) {
  const config = {
    paid: { label: 'Pago', class: 'status-paid' },
    completed: { label: 'Concluído', class: 'status-paid' },
    pending: { label: 'Pendente', class: 'status-pending' },
    overdue: { label: 'Vencido', class: 'status-overdue' },
    received: { label: 'Recebido', class: 'status-paid' },
  }
  const { label, class: cls } = config[status] || config.pending

  return (
    <span className={`status-badge ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'currentColor' }} />
      {label}
    </span>
  )
}

export function ProgressBar({ value, max, color, height = 8 }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div className="relative rounded-full overflow-hidden" style={{ height, background: 'var(--surface-3)' }}>
      <div
        className="h-full rounded-full transition-all duration-1000 ease-out"
        style={{
          width: `${pct}%`,
          background: color || 'var(--brand-gradient)',
        }}
      />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: 'var(--surface-2)' }}
      >
        <Icon size={28} style={{ color: 'var(--text-muted)' }} />
      </div>
      <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      <p className="text-sm mb-6 max-w-sm" style={{ color: 'var(--text-muted)' }}>{description}</p>
      {action && (
        <button onClick={onAction} className="btn-primary text-sm">
          {action}
        </button>
      )}
    </div>
  )
}

export function SectionHeader({ title, subtitle, action, onAction }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        {subtitle && <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      {action && (
        <button onClick={onAction} className="text-sm font-semibold text-brand-500 hover:text-brand-600 transition-colors">
          {action}
        </button>
      )}
    </div>
  )
}

export function Skeleton({ className = '', width, height }) {
  return (
    <div
      className={`rounded-xl animate-shimmer ${className}`}
      style={{
        width,
        height,
        background: 'linear-gradient(90deg, var(--surface-2) 25%, var(--surface-3) 50%, var(--surface-2) 75%)',
        backgroundSize: '200% 100%',
      }}
    />
  )
}
