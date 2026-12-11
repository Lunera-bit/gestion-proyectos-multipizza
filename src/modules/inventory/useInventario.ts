import { useAuth } from '../../auth/AuthProvider'

export function useInventario() {
  const { insumos, lotes, movimientos, datosListos } = useAuth()
  return { insumos, lotes, movimientos, loading: !datosListos }
}
