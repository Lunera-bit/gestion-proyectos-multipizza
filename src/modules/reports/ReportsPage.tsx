import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, Filter, Search } from 'lucide-react'
import { toast } from 'sonner'
import MetricBar, { type MetricItem } from '../../components/MetricBar'
import PageHeader from '../../components/PageHeader'
import { useInventario } from '../inventory/useInventario'
import { formatDate, formatDateTime, formatMoney, fromDateInputValue, toDateInputValue } from '../../lib/format'
import type { Movimiento, TipoMovimiento } from '../../types'

const COLORES_TIPO: Record<TipoMovimiento, string> = {
  entrada: '#10b981',
  salida: '#0ea5e9',
  merma: '#e11d48',
}

type DiarioItem = { fecha: string; movimientos: number; cantidad: number }

export default function ReportsPage() {
  const { insumos, lotes, movimientos, loading } = useInventario()
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [tipo, setTipo] = useState<TipoMovimiento | 'todos'>('todos')
  const [insumoId, setInsumoId] = useState('todos')
  const [busqueda, setBusqueda] = useState('')

  const nombres = useMemo(() => new Map(insumos.map((i) => [i.id, i.nombre])), [insumos])
  const costos = useMemo(() => new Map(lotes.map((l) => [l.id, l.costoUnitario])), [lotes])

  const filtrados = useMemo(() => {
    const inicio = desde ? fromDateInputValue(desde) : null
    const fin = hasta ? new Date(fromDateInputValue(hasta).getTime() + 86400000 - 1) : null
    const q = busqueda.trim().toLowerCase()

    return movimientos.filter((mov) => {
      const fecha = mov.fecha?.toDate?.() || null
      if (inicio && (!fecha || fecha < inicio)) return false
      if (fin && (!fecha || fecha > fin)) return false
      if (tipo !== 'todos' && mov.tipo !== tipo) return false
      if (insumoId !== 'todos' && mov.insumoId !== insumoId) return false
      if (q && !(nombres.get(mov.insumoId) || '').toLowerCase().includes(q) && !mov.motivo.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [movimientos, desde, hasta, tipo, insumoId, busqueda, nombres])

  const kpis = useMemo(() => {
    const entradas = filtrados.filter((m) => m.tipo === 'entrada')
    const salidas = filtrados.filter((m) => m.tipo === 'salida')
    const mermas = filtrados.filter((m) => m.tipo === 'merma')
    const valorMermas = mermas.reduce(
      (sum, m) => sum + m.cantidad * (costos.get(m.loteId || '') || 0),
      0
    )
    return {
      total: filtrados.length,
      entradas: entradas.reduce((s, m) => s + m.cantidad, 0),
      salidas: salidas.reduce((s, m) => s + m.cantidad, 0),
      mermas: mermas.reduce((s, m) => s + m.cantidad, 0),
      valorMermas,
    }
  }, [filtrados, costos])

  const porTipo = useMemo(
    () =>
      (['entrada', 'salida', 'merma'] as TipoMovimiento[]).map((valor) => ({
        nombre: valor.charAt(0).toUpperCase() + valor.slice(1),
        cantidad: filtrados
          .filter((m) => m.tipo === valor)
          .reduce((s, m) => s + m.cantidad, 0),
        movimientos: filtrados.filter((m) => m.tipo === valor).length,
        color: COLORES_TIPO[valor],
      })),
    [filtrados]
  )

  const mermasPorInsumo = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const mov of filtrados) {
      if (mov.tipo !== 'merma') continue
      mapa.set(mov.insumoId, (mapa.get(mov.insumoId) || 0) + mov.cantidad)
    }
    return [...mapa.entries()]
      .map(([id, cantidad]) => ({
        nombre: nombres.get(id) || id,
        cantidad: Number(cantidad.toFixed(2)),
      }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 8)
  }, [filtrados, nombres])

  const diario = useMemo(() => {
    const mapa = new Map<string, DiarioItem>()
    for (const mov of filtrados) {
      const fecha = mov.fecha?.toDate?.()
      if (!fecha) continue
      const clave = toDateInputValue(fecha)
      const actual = mapa.get(clave) || { fecha: clave, movimientos: 0, cantidad: 0 }
      actual.movimientos += 1
      actual.cantidad += mov.cantidad
      mapa.set(clave, actual)
    }
    return [...mapa.values()].sort((a, b) => a.fecha.localeCompare(b.fecha))
  }, [filtrados])

  function exportarCsv() {
    if (filtrados.length === 0) {
      toast.error('No hay datos para exportar con estos filtros.')
      return
    }
    const filas = [
      ['Fecha', 'Tipo', 'Insumo', 'Cantidad', 'Motivo', 'Responsable'],
      ...filtrados.map((mov) => [
        formatDateTime(mov.fecha),
        mov.tipo,
        nombres.get(mov.insumoId) || mov.insumoId,
        String(mov.cantidad),
        mov.motivo,
        mov.usuarioNombre || 'Sistema',
      ]),
    ]
    const csv = filas
      .map((fila) => fila.map((valor) => `"${valor.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `reporte-multipizza-${toDateInputValue(new Date())}.csv`
    enlace.click()
    URL.revokeObjectURL(url)
    toast.success('Reporte exportado')
  }

  const metricas: MetricItem[] = [
    { label: 'Movimientos', value: kpis.total },
    { label: 'Entradas', value: kpis.entradas, tone: 'success' },
    { label: 'Salidas', value: kpis.salidas, tone: 'info' },
    { label: 'Mermas', value: kpis.mermas, tone: 'alert' },
    { label: 'Valor mermas', value: formatMoney(kpis.valorMermas), tone: 'warning' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reportes"
        description="Movimientos de inventario, mermas y su impacto en tiempo real."
        actions={
          <button className="btn-secondary" onClick={exportarCsv}>
            <Download className="h-4 w-4" /> Exportar CSV
          </button>
        }
      />

      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Filter className="h-4 w-4" /> Filtros
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label" htmlFor="desde">Desde</label>
            <input id="desde" type="date" className="input" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="hasta">Hasta</label>
            <input id="hasta" type="date" className="input" value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="tipo">Tipo</label>
            <select id="tipo" className="input" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimiento | 'todos')}>
              <option value="todos">Todos</option>
              <option value="entrada">Entradas</option>
              <option value="salida">Salidas</option>
              <option value="merma">Mermas</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="insumo">Insumo</label>
            <select id="insumo" className="input" value={insumoId} onChange={(e) => setInsumoId(e.target.value)}>
              <option value="todos">Todos</option>
              {insumos.map((insumo) => (
                <option key={insumo.id} value={insumo.id}>{insumo.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="busqueda">Buscar</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input id="busqueda" className="input pl-9" placeholder="Motivo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
          </div>
        </div>
        {(desde || hasta || tipo !== 'todos' || insumoId !== 'todos' || busqueda) && (
          <button
            className="mt-3 text-xs font-semibold text-orange-600"
            onClick={() => {
              setDesde('')
              setHasta('')
              setTipo('todos')
              setInsumoId('todos')
              setBusqueda('')
            }}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <MetricBar items={metricas} columns={5} />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <div className="panel-head mb-4">
            <div>
              <h2 className="panel-title">Movimientos por tipo</h2>
              <p className="panel-subtitle">Cantidad total de insumos</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porTipo} margin={{ top: 16, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => [`${value}`, 'Cantidad']} />
                <Bar dataKey="cantidad" radius={[6, 6, 0, 0]} barSize={54}>
                  {porTipo.map((item) => <Cell key={item.nombre} fill={item.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <div className="panel-head mb-4">
            <div>
              <h2 className="panel-title">Mermas por insumo</h2>
              <p className="panel-subtitle">Principales pérdidas registradas</p>
            </div>
          </div>
          <div className="h-64">
            {mermasPorInsumo.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400">Sin mermas en el período.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mermasPorInsumo} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="nombre" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [`${value}`, 'Cantidad']} />
                  <Bar dataKey="cantidad" fill="#e11d48" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <section className="card p-5">
        <div className="panel-head mb-4">
          <div>
            <h2 className="panel-title">Evolución diaria</h2>
            <p className="panel-subtitle">Número de movimientos por fecha</p>
          </div>
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
        </div>
        <div className="h-64">
          {diario.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-slate-400">Sin datos en el período.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={diario} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="movimientos" stroke="#ea580c" strokeWidth={2} dot={{ r: 3 }} name="Movimientos" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Insumo</th>
              <th>Cantidad</th>
              <th>Motivo</th>
              <th>Responsable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((mov: Movimiento) => (
              <tr key={mov.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap text-slate-500">{formatDate(mov.fecha)}</td>
                <td>
                  <span
                    className="badge"
                    style={{
                      backgroundColor: `${COLORES_TIPO[mov.tipo]}1a`,
                      color: COLORES_TIPO[mov.tipo],
                      boxShadow: `inset 0 0 0 1px ${COLORES_TIPO[mov.tipo]}33`,
                    }}
                  >
                    {mov.tipo}
                  </span>
                </td>
                <td className="font-medium text-slate-800">{nombres.get(mov.insumoId) || mov.insumoId}</td>
                <td>{mov.cantidad}</td>
                <td className="text-slate-500">{mov.motivo}</td>
                <td className="text-slate-500">{mov.usuarioNombre || 'Sistema'}</td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Cargando…' : 'No hay movimientos con esos filtros.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
