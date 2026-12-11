import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../../auth/AuthProvider'
import { formatDateTime } from '../../lib/format'
import MetricBar, { type MetricItem } from '../../components/MetricBar'
import PageHeader from '../../components/PageHeader'
import {
  DIAS_ALERTA_DEFAULT,
  ESTADOS_PEDIDO,
  ETIQUETAS_ESTADO_PEDIDO,
} from '../../lib/constants'
import { estadoLote } from '../../lib/peps'

const COLORES_STOCK = {
  sin: '#e11d48',
  bajo: '#f59e0b',
  normal: '#10b981',
}

const COLORES_ESTADO = {
  vigente: '#10b981',
  proximo: '#f59e0b',
  vencido: '#e11d48',
}

type DatoStock = {
  nombre: string
  stock: number
  minimo: number
  unidad: string
  porcentaje: number
  estado: string
}

type DatoPedido = {
  nombre: string
  cantidad: number
  porcentaje: number
}

function StockTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: DatoStock }> }) {
  if (!active || !payload?.length) return null
  const dato = payload[0].payload
  const color = COLORES_STOCK[dato.estado as keyof typeof COLORES_STOCK]
  return (
    <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-[0_8px_24px_-12px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
      <p className="flex items-center gap-2 font-semibold text-slate-800">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        {dato.nombre}
      </p>
      <p className="mt-1 text-slate-500">
        Stock: <strong className="tabular-nums text-slate-700">{dato.stock} {dato.unidad}</strong>
      </p>
      <p className="text-slate-500">
        Mínimo: <strong className="tabular-nums text-slate-700">{dato.minimo} {dato.unidad}</strong>
      </p>
      <p className="mt-1 font-semibold tabular-nums" style={{ color }}>
        {dato.porcentaje}% del mínimo
      </p>
    </div>
  )
}

function PedidosTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: DatoPedido }> }) {
  if (!active || !payload?.length) return null
  const dato = payload[0].payload
  return (
    <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-[0_8px_24px_-12px_rgba(15,23,42,0.45)] ring-1 ring-slate-200">
      <p className="flex items-center gap-2 font-semibold text-slate-800">
        <span className="h-2 w-2 rounded-full bg-orange-600" />
        {dato.nombre}
      </p>
      <p className="mt-1 text-slate-500">
        Cantidad: <strong className="tabular-nums text-slate-700">{dato.cantidad} pedidos</strong>
      </p>
      <p className="font-semibold tabular-nums text-orange-700">{dato.porcentaje}% del total</p>
    </div>
  )
}

function etiquetaPorcentaje(props: { percent?: number }) {
  return `${Math.round((props.percent || 0) * 100)}%`
}

export default function DashboardPage() {
  const { perfil, insumos, lotes, pedidos, movimientos } = useAuth()

  const kpis = useMemo(() => {
    const lotesActivos = lotes.filter((l) => l.cantidadDisponible > 0)
    return {
      insumos: insumos.length,
      stockBajo: insumos.filter((i) => i.stockActual <= i.stockMinimo).length,
      porVencer: lotesActivos.filter((l) => estadoLote(l, DIAS_ALERTA_DEFAULT) !== 'vigente').length,
      pedidosPendientes: pedidos.filter(
        (p) => p.estado === 'pendiente' || p.estado === 'preparacion'
      ).length,
    }
  }, [insumos, lotes, pedidos])

  const metricas: MetricItem[] = [
    {
      label: 'Insumos registrados',
      value: kpis.insumos,
      tone: 'brand',
      hint: 'Abrir inventario',
      to: '/inventario',
    },
    {
      label: 'Stock bajo',
      value: kpis.stockBajo,
      tone: 'warning',
      hint: 'Revisar mínimos',
      to: '/inventario',
    },
    {
      label: 'Lotes por vencer',
      value: kpis.porVencer,
      tone: 'alert',
      hint: 'Ver vencimientos',
      to: '/vencimientos',
    },
    {
      label: 'Pedidos activos',
      value: kpis.pedidosPendientes,
      tone: 'info',
      hint: 'Ver cartelera',
      to: '/pedidos',
    },
  ]

  const stockChart = useMemo(() => {
    return insumos
      .map((insumo) => {
        const proporcion = insumo.stockMinimo > 0 ? insumo.stockActual / insumo.stockMinimo : 2
        const estado = insumo.stockActual <= 0 ? 'sin' : insumo.stockActual <= insumo.stockMinimo ? 'bajo' : 'normal'
        return {
          nombre: insumo.nombre.length > 18 ? `${insumo.nombre.slice(0, 17)}…` : insumo.nombre,
          stock: Number(insumo.stockActual.toFixed(2)),
          minimo: insumo.stockMinimo,
          unidad: insumo.unidad,
          estado,
          porcentaje: insumo.stockMinimo > 0
            ? Math.min(999, Math.round((insumo.stockActual / insumo.stockMinimo) * 100))
            : 200,
          proporcion,
        }
      })
      .sort((a, b) => a.proporcion - b.proporcion)
      .slice(0, 8)
  }, [insumos])

  const vencimientosChart = useMemo(() => {
    const activos = lotes.filter((l) => l.cantidadDisponible > 0)
    return [
      {
        name: 'Vigentes',
        value: activos.filter((l) => estadoLote(l, DIAS_ALERTA_DEFAULT) === 'vigente').length,
        color: COLORES_ESTADO.vigente,
      },
      {
        name: 'Por vencer',
        value: activos.filter((l) => estadoLote(l, DIAS_ALERTA_DEFAULT) === 'proximo').length,
        color: COLORES_ESTADO.proximo,
      },
      {
        name: 'Vencidos',
        value: activos.filter((l) => estadoLote(l, DIAS_ALERTA_DEFAULT) === 'vencido').length,
        color: COLORES_ESTADO.vencido,
      },
    ].filter((item) => item.value > 0)
  }, [lotes])

  const pedidosChart = useMemo(() => {
    const total = pedidos.length || 1
    return ESTADOS_PEDIDO.map((estado) => {
      const cantidad = pedidos.filter((p) => p.estado === estado).length
      return {
        nombre: ETIQUETAS_ESTADO_PEDIDO[estado],
        cantidad,
        porcentaje: Math.round((cantidad / total) * 100),
      }
    })
  }, [pedidos])

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hola, ${perfil?.nombre?.split(' ')[0] || 'bienvenido'}`}
        description="Resumen operativo de Multipizza en tiempo real."
      />

      <MetricBar items={metricas} />

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <div className="panel-head mb-4">
            <div>
              <h2 className="panel-title">Semáforo de stock</h2>
              <p className="panel-subtitle">
                Stock actual frente al mínimo · 8 insumos más críticos
              </p>
            </div>
            <div className="flex gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" /> Normal</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-500" /> Bajo</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-500" /> Sin stock</span>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockChart} layout="vertical" margin={{ left: 8, right: 52, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="nombre" width={130} tick={{ fontSize: 11 }} />
                <Tooltip content={<StockTooltip />} />
                <ReferenceLine x={0} stroke="#cbd5e1" />
                <Bar dataKey="stock" radius={[0, 6, 6, 0]} barSize={14}>
                  {stockChart.map((item) => (
                    <Cell key={item.nombre} fill={COLORES_STOCK[item.estado as keyof typeof COLORES_STOCK]} />
                  ))}
                  <LabelList
                    dataKey="stock"
                    position="right"
                    formatter={(value: number) => `${value}`}
                    fill="#475569"
                    fontSize={10}
                  />
                </Bar>
                <Bar dataKey="minimo" fill="#cbd5e1" radius={[0, 6, 6, 0]} barSize={6} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Estado de lotes</h2>
              <p className="panel-subtitle">Lotes con stock disponible</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={vencimientosChart}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  label={etiquetaPorcentaje}
                  labelLine={false}
                >
                  {vencimientosChart.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <div className="panel-head mb-4">
            <div>
              <h2 className="panel-title">Pedidos por estado</h2>
              <p className="panel-subtitle">Distribución actual de la cartelera</p>
            </div>
            <Link to="/pedidos" className="link-action">Ver pedidos</Link>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pedidosChart} margin={{ left: 0, right: 12, top: 4, bottom: 4 }}>
                <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip content={<PedidosTooltip />} />
                <Bar dataKey="cantidad" fill="#ea580c" radius={[6, 6, 0, 0]} barSize={38}>
                  <LabelList
                    dataKey="cantidad"
                    position="top"
                    formatter={(value: number) => `${value}`}
                    fill="#9a3412"
                    fontSize={11}
                    fontWeight={600}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="panel-title">Últimos movimientos</h2>
            <Link to="/reportes" className="link-action">Ver reportes</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {movimientos.slice(0, 5).map((mov) => (
              <div key={mov.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    <span className="capitalize">{mov.tipo}</span> · {mov.motivo}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {formatDateTime(mov.fecha)} · {mov.usuarioNombre || 'Sistema'}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-700">
                  {mov.tipo === 'entrada' ? '+' : '−'} {mov.cantidad}
                </span>
              </div>
            ))}
            {movimientos.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-400">Aún no hay movimientos.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
