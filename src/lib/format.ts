import type { Timestamp } from 'firebase/firestore'

type FechaValor = Timestamp | Date | null | undefined

export function toDate(value: FechaValor): Date | null {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof (value as Timestamp).toDate === 'function') return (value as Timestamp).toDate()
  return null
}

export function formatDate(value: FechaValor): string {
  const date = toDate(value)
  return date ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium' }).format(date) : '—'
}

export function formatDateTime(value: FechaValor): string {
  const date = toDate(value)
  return date
    ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(date)
    : '—'
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value || 0)
}

export function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromDateInputValue(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}
