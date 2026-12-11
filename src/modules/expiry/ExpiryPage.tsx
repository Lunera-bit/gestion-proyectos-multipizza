import { useMemo, useState } from 'react'
import { Search, TriangleAlert } from 'lucide-react'
import MetricBar, { type MetricItem } from '../../components/MetricBar'
import PageHeader from '../../components/PageHeader'
import { useVencimientos } from './useVencimientos'
import { formatDate, formatMoney } from '../../lib/format'
import type { EstadoLote, LoteConEstado } from '../../types'

const CONFIG_ESTADO: Record<
  EstadoLote,
  { label: string; badge: string; fila: string }
> = {
  vencido: {
    label: 'Vencido',
    badge: 'bg-rose-100 text-rose-700 ring-rose-200',
    fila: 'bg-rose-50/60',
  },
  proximo: {
    label: 'Próximo a vencer',
    badge: 'bg-amber-100 text-amber-700 ring-amber-200',
    fila: 'bg-amber-50/60',
  },
  vigente: {
    label: 'Vigente',
    badge: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
    fila: '',
  },
}

function textoDias(lote: LoteConEstado): string {
  const dias = lote.diasParaVencer
  if (!Number.isFinite(dias)) return '—'
  if (dias < 0) return `Venció hace ${Math.abs(dias)} d`
  if (dias === 0) return 'Vence hoy'
  return `${dias} d`
}

export default function ExpiryPage() {
  const { lotesConEstado, insumos, diasAlerta, loading } = useVencimientos()
  const [search, setSearch] = useState('')
  const [estado, setEstado] = useState<EstadoLote | 'todos'>('todos')
  const [insumoId, setInsumoId] = useState('todos')
  const [incluirAgotados, setIncluirAgotados] = useState(false)

  const activos = useMemo(
    () => lotesConEstado.filter((lote) => lote.cantidadDisponible > 0),
    [lotesConEstado]
  )

  const kpis = useMemo(() => {
    const vencidos = activos.filter((l) => l.estado === 'vencido')
    const proximos = activos.filter((l) => l.estado === 'proximo')
    const riesgo = [...vencidos, ...proximos].reduce(
      (total, l) => total + l.cantidadDisponible * l.costoUnitario,
      0
    )
    return {
      vencidos: vencidos.length,
      proximos: proximos.length,
      vigentes: activos.filter((l) => l.estado === 'vigente').length,
      riesgo,
    }
  }, [activos])

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase()
    const lista = incluirAgotados ? lotesConEstado : activos
    return lista.filter((lote) => {
      const coincideEstado = estado === 'todos' || lote.estado === estado
      const coincideInsumo = insumoId === 'todos' || lote.insumoId === insumoId
      const coincideTexto =
        !q ||
        (lote.nombreInsumo || '').toLowerCase().includes(q) ||
        lote.id.toLowerCase().includes(q)
      return coincideEstado && coincideInsumo && coincideTexto
    })
  }, [lotesConEstado, activos, estado, insumoId, search, incluirAgotados])

  const metricas: MetricItem[] = [
    { label: 'Lotes vencidos', value: kpis.vencidos, tone: 'alert' },
    { label: `Por vencer (${diasAlerta} d)`, value: kpis.proximos, tone: 'warning' },
    { label: 'Vigentes', value: kpis.vigentes, tone: 'success' },
    { label: 'Valor en riesgo', value: formatMoney(kpis.riesgo), tone: 'brand' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vencimientos"
        description={`Control PEPS de lotes · alerta configurada a ${diasAlerta} días`}
      />

      <MetricBar items={metricas} />

      {kpis.vencidos > 0 && (
        <div className="notice notice--danger">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Hay <strong>{kpis.vencidos} lote(s) vencidos</strong> con stock disponible. No deben
            consumirse: regístralos como merma desde Inventario.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9 sm:w-64"
              placeholder="Buscar insumo o lote…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input sm:w-52"
            value={insumoId}
            onChange={(e) => setInsumoId(e.target.value)}
          >
            <option value="todos">Todos los insumos</option>
            {insumos.map((insumo) => (
              <option key={insumo.id} value={insumo.id}>
                {insumo.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            className="input sm:w-48"
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoLote | 'todos')}
          >
            <option value="todos">Todos los estados</option>
            <option value="vencido">Vencidos</option>
            <option value="proximo">Por vencer</option>
            <option value="vigente">Vigentes</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 accent-orange-600"
              checked={incluirAgotados}
              onChange={(e) => setIncluirAgotados(e.target.checked)}
            />
            Incluir agotados
          </label>
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-400">Cargando lotes…</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Orden PEPS</th>
                <th>Insumo</th>
                <th>Lote</th>
                <th>Ingreso</th>
                <th>Vencimiento</th>
                <th>Días</th>
                <th>Stock</th>
                <th>Costo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((lote) => {
                const config = CONFIG_ESTADO[lote.estado]
                return (
                  <tr key={lote.id} className={`hover:bg-slate-50 ${config.fila}`}>
                    <td className="font-semibold text-slate-500">#{lote.ordenPeps}</td>
                    <td className="font-semibold text-slate-800">{lote.nombreInsumo}</td>
                    <td className="font-mono text-xs text-slate-500">{lote.id}</td>
                    <td className="whitespace-nowrap text-slate-500">{formatDate(lote.fechaIngreso)}</td>
                    <td className="whitespace-nowrap text-slate-500">
                      {formatDate(lote.fechaVencimiento)}
                    </td>
                    <td className="whitespace-nowrap font-medium text-slate-700">
                      {textoDias(lote)}
                    </td>
                    <td>{lote.cantidadDisponible}</td>
                    <td>{formatMoney(lote.costoUnitario)}</td>
                    <td>
                      <span className={`badge ${config.badge}`}>{config.label}</span>
                    </td>
                  </tr>
                )
              })}
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-400">
                    No hay lotes con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
