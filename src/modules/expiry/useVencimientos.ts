import { useMemo } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { DIAS_ALERTA_DEFAULT } from '../../lib/constants'
import { diasParaVencer, estadoLote } from '../../lib/peps'
import type { Lote, LoteConEstado } from '../../types'

export function useVencimientos() {
  const { insumos, lotes, configAlertas, datosListos } = useAuth()
  const diasAlerta = configAlertas?.diasAlerta || DIAS_ALERTA_DEFAULT

  const lotesConEstado = useMemo<LoteConEstado[]>(() => {
    const nombres = new Map(insumos.map((i) => [i.id, i.nombre]))
    const porInsumo = new Map<string, Lote[]>()

    for (const lote of lotes) {
      const lista = porInsumo.get(lote.insumoId) || []
      lista.push(lote)
      porInsumo.set(lote.insumoId, lista)
    }

    const ordenPeps = new Map<string, number>()
    for (const lista of porInsumo.values()) {
      lista
        .slice()
        .sort((a, b) => a.fechaIngreso.toMillis() - b.fechaIngreso.toMillis())
        .forEach((lote, index) => ordenPeps.set(lote.id, index + 1))
    }

    return lotes.map((lote) => ({
      ...lote,
      estado: estadoLote(lote, diasAlerta),
      diasParaVencer: diasParaVencer(lote),
      nombreInsumo: nombres.get(lote.insumoId) || 'Insumo eliminado',
      ordenPeps: ordenPeps.get(lote.id),
    }))
  }, [insumos, lotes, diasAlerta])

  return { insumos, lotesConEstado, diasAlerta, loading: !datosListos }
}
