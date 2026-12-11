import type { EstadoLote, Lote } from '../types'
import { DIAS_ALERTA_DEFAULT } from './constants'

export type AsignacionLote = {
  loteId: string
  cantidad: number
  costoUnitario: number
}

export function estadoLote(lote: Lote, diasAlerta = DIAS_ALERTA_DEFAULT): EstadoLote {
  if (!lote.fechaVencimiento) return 'vigente'
  const vencimiento = lote.fechaVencimiento.toMillis()
  const hoy = Date.now()
  if (vencimiento < hoy) return 'vencido'
  if (vencimiento <= hoy + diasAlerta * 86400000) return 'proximo'
  return 'vigente'
}

export function diasParaVencer(lote: Lote): number {
  if (!lote.fechaVencimiento) return Infinity
  return Math.ceil((lote.fechaVencimiento.toMillis() - Date.now()) / 86400000)
}

/**
 * Consume lotes usando PEPS (primero en entrar, primero en salir).
 * Excluye lotes vencidos: esos deben registrarse como merma.
 */
export function consumirLotes(
  lotes: Lote[],
  cantidad: number,
  incluirVencidos = false
): { asignaciones: AsignacionLote[]; faltante: number } {
  const candidatos = lotes
    .filter((lote) => lote.cantidadDisponible > 0 && (incluirVencidos || estadoLote(lote) !== 'vencido'))
    .sort((a, b) => a.fechaIngreso.toMillis() - b.fechaIngreso.toMillis())

  let restante = cantidad
  const asignaciones: AsignacionLote[] = []

  for (const lote of candidatos) {
    if (restante <= 0) break
    const usar = Math.min(lote.cantidadDisponible, restante)
    if (usar <= 0) continue
    asignaciones.push({ loteId: lote.id, cantidad: usar, costoUnitario: lote.costoUnitario })
    restante -= usar
  }

  return { asignaciones, faltante: Number(restante.toFixed(3)) }
}
