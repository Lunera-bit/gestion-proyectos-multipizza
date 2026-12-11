import { useMemo } from 'react'
import { useAuth } from '../../auth/AuthProvider'

export function usePedidos() {
  const { pedidos: pedidosCrudos, productos, insumos, lotes, datosListos } = useAuth()

  const pedidos = useMemo(
    () =>
      [...pedidosCrudos].sort(
        (a, b) => (b.fechaCreacion?.toMillis?.() ?? 0) - (a.fechaCreacion?.toMillis?.() ?? 0)
      ),
    [pedidosCrudos]
  )

  return { pedidos, productos, insumos, lotes, loading: !datosListos }
}
