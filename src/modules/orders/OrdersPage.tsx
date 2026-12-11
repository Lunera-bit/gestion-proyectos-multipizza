import { useMemo, useState } from 'react'
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { Eye, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import MetricBar, { type MetricItem } from '../../components/MetricBar'
import PageHeader from '../../components/PageHeader'
import { usePedidos } from './usePedidos'
import PedidoModal from './PedidoModal'
import Modal from '../../components/Modal'
import { db } from '../../firebase/config'
import {
  CLASES_ESTADO_PEDIDO,
  ESTADOS_PEDIDO,
  ETIQUETAS_ESTADO_PEDIDO,
} from '../../lib/constants'
import { formatDateTime, formatMoney } from '../../lib/format'
import type { EstadoPedido, Pedido } from '../../types'

export default function OrdersPage() {
  const { pedidos, productos, insumos, lotes, loading } = usePedidos()
  const [open, setOpen] = useState(false)
  const [detalle, setDetalle] = useState<Pedido | null>(null)
  const [estado, setEstado] = useState<EstadoPedido | 'todos'>('todos')
  const [search, setSearch] = useState('')

  const siguienteCodigo = useMemo(() => {
    const numeros = pedidos
      .map((p) => Number(p.codigo?.split('-')[1]))
      .filter((n) => Number.isFinite(n))
    return `MP-${String(Math.max(0, ...numeros) + 1).padStart(3, '0')}`
  }, [pedidos])

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase()
    return pedidos.filter((pedido) => {
      const coincideEstado = estado === 'todos' || pedido.estado === estado
      const coincideTexto =
        !q ||
        pedido.codigo.toLowerCase().includes(q) ||
        pedido.cliente.toLowerCase().includes(q)
      return coincideEstado && coincideTexto
    })
  }, [pedidos, estado, search])

  const kpis = useMemo(() => {
    const activos = pedidos.filter((p) => p.estado === 'pendiente' || p.estado === 'preparacion')
    const completados = pedidos.filter((p) => p.estado === 'completado')
    const ingresos = completados.reduce((sum, p) => sum + p.total, 0)
    return {
      activos: activos.length,
      completados: completados.length,
      ingresos,
      ticket: completados.length ? ingresos / completados.length : 0,
    }
  }, [pedidos])

  async function cambiarEstado(pedido: Pedido, nuevoEstado: EstadoPedido) {
    try {
      await updateDoc(doc(db, 'pedidos', pedido.id), {
        estado: nuevoEstado,
        fechaActualizacion: serverTimestamp(),
      })
      toast.success(`${pedido.codigo} → ${ETIQUETAS_ESTADO_PEDIDO[nuevoEstado]}`)
    } catch {
      toast.error('No se pudo actualizar el pedido')
    }
  }

  const metricas: MetricItem[] = [
    { label: 'Pedidos activos', value: kpis.activos, tone: 'info' },
    { label: 'Completados', value: kpis.completados, tone: 'success' },
    { label: 'Ingresos', value: formatMoney(kpis.ingresos), tone: 'brand' },
    { label: 'Ticket promedio', value: formatMoney(kpis.ticket), tone: 'violet' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pedidos"
        description={`Gestión en tiempo real · próximo código ${siguienteCodigo}`}
        actions={
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Nuevo pedido
          </button>
        }
      />

      <MetricBar items={metricas} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9 sm:w-72"
            placeholder="Buscar por código o cliente…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input sm:w-56"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoPedido | 'todos')}
        >
          <option value="todos">Todos los estados</option>
          {ESTADOS_PEDIDO.map((value) => (
            <option key={value} value={value}>
              {ETIQUETAS_ESTADO_PEDIDO[value]}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-400">Cargando pedidos…</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Productos</th>
                <th>Total</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((pedido) => (
                <tr key={pedido.id} className="hover:bg-slate-50">
                  <td className="font-semibold text-slate-800">{pedido.codigo}</td>
                  <td className="text-slate-600">{pedido.cliente}</td>
                  <td className="capitalize text-slate-500">{pedido.tipo}</td>
                  <td className="text-slate-500">
                    {pedido.items.reduce((sum, item) => sum + item.cantidad, 0)} und
                  </td>
                  <td className="font-semibold text-slate-800">{formatMoney(pedido.total)}</td>
                  <td className="whitespace-nowrap text-slate-500">
                    {formatDateTime(pedido.fechaCreacion)}
                  </td>
                  <td>
                    <span className={`badge ${CLASES_ESTADO_PEDIDO[pedido.estado]}`}>
                      {ETIQUETAS_ESTADO_PEDIDO[pedido.estado]}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <select
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
                        value={pedido.estado}
                        onChange={(e) => cambiarEstado(pedido, e.target.value as EstadoPedido)}
                        aria-label={`Cambiar estado de ${pedido.codigo}`}
                      >
                        {ESTADOS_PEDIDO.map((value) => (
                          <option key={value} value={value}>
                            {ETIQUETAS_ESTADO_PEDIDO[value]}
                          </option>
                        ))}
                      </select>
                      <button
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-orange-600"
                        onClick={() => setDetalle(pedido)}
                        aria-label={`Ver detalle de ${pedido.codigo}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                    No hay pedidos con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <PedidoModal
        open={open}
        onClose={() => setOpen(false)}
        productos={productos}
        insumos={insumos}
        lotes={lotes}
        siguienteCodigo={siguienteCodigo}
      />

      <Modal
        open={!!detalle}
        onClose={() => setDetalle(null)}
        title={`Detalle ${detalle?.codigo || ''}`}
        description={detalle ? `${detalle.cliente} · ${formatDateTime(detalle.fechaCreacion)}` : ''}
      >
        {detalle && (
          <div className="space-y-4">
            <div className="space-y-2">
              {detalle.items.map((item, index) => (
                <div key={index} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">
                      {item.cantidad} × {item.nombre}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.ingredientes
                        .map((i) => `${i.cantidadTotal} kg ${i.insumoId}`)
                        .join(', ')}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-700">{formatMoney(item.subtotal)}</span>
                </div>
              ))}
            </div>
            {detalle.notas && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                <strong>Notas:</strong> {detalle.notas}
              </p>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
              <span>Total</span>
              <span>{formatMoney(detalle.total)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
