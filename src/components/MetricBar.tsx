import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type MetricTone = 'default' | 'brand' | 'alert' | 'warning' | 'success' | 'info' | 'violet'

export type MetricItem = {
  label: string
  value: string | number
  hint?: string
  tone?: MetricTone
  to?: string
}

const TONES: Record<MetricTone, string> = {
  default: 'metric-dot',
  brand: 'metric-dot metric-dot--brand',
  alert: 'metric-dot metric-dot--alert',
  warning: 'metric-dot metric-dot--warning',
  success: 'metric-dot metric-dot--success',
  info: 'metric-dot metric-dot--info',
  violet: 'metric-dot metric-dot--violet',
}

type Props = {
  items: MetricItem[]
  columns?: 4 | 5
  label?: string
}

function MetricContent({ item }: { item: MetricItem }) {
  return (
    <>
      <span className="metric-label-row">
        <span className={TONES[item.tone || 'default']} aria-hidden="true" />
        {item.label}
      </span>
      <span className="metric-value">{item.value}</span>
      {item.hint && <span className="metric-hint">{item.hint}</span>}
    </>
  )
}

export default function MetricBar({ items, columns = 4, label = 'Indicadores' }: Props) {
  const grid = columns === 5 ? 'sm:grid-cols-3 xl:grid-cols-5' : 'sm:grid-cols-3 xl:grid-cols-4'
  const odd = items.length % 2 === 1 ? 'col-span-2 sm:col-span-1' : ''

  return (
    <section className={`metric-bar ${grid}`} aria-label={label}>
      {items.map((item) => {
        const className = `metric ${odd}`
        return item.to ? (
          <Link key={item.label} to={item.to} className={className}>
            <MetricContent item={item} />
          </Link>
        ) : (
          <div key={item.label} className={className}>
            <MetricContent item={item} />
          </div>
        )
      })}
    </section>
  )
}

export function metricHint(icon: ReactNode, text: string) {
  return (
    <span className="inline-flex items-center gap-1">
      {icon}
      {text}
    </span>
  )
}
