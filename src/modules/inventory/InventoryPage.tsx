import { useMemo, useState } from 'react'
import { ArrowDownUp, Pencil, Plus, Search, TriangleAlert } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { useInventario } from './useInventario'
import InsumoModal from './InsumoModal'
import MovimientoModal from './MovimientoModal'
import { formatDate, formatMoney } from '../../lib/format'
import type { Insumo, TipoMovimiento } from '../../types'

type Tab = 'insumos' | 'movimientos'

export default function InventoryPage() {
  const { insumos, lotes, movimientos, loading } = useInventario()
  const [tab, setTab] = useState<Tab>('insumos')
  const [search, setSearch] = useState('')
  const [soloBajo, setSoloBajo] = useState(false)
  const [tipoFiltro, setTipoFiltro] = useState<TipoMovimiento | 'todos'>('todos')
  const [insumoModal, setInsumoModal] = useState(false)
  const [movimientoModal, setMovimientoModal] = useState(false)
  const [editando, setEditando] = useState<Insumo | null>(null)

  const nombreInsumo = useMemo(
    () => new Map(insumos.map((i) => [i.id, i.nombre])),
    [insumos]
  )

  const insumosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase()
    return insumos.filter((insumo) => {
      const coincide = !q ||
        insumo.nombre.toLowerCase().includes(q) ||
        insumo.categoria.toLowerCase().includes(q) ||
        insumo.proveedor.toLowerCase().includes(q)
      const bajo = !soloBajo || insumo.stockActual <= insumo.stockMinimo
      return coincide && bajo
    })
  }, [insumos, search, soloBajo])

  const movimientosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase()
    return movimientos.filter((mov) => {
      const coincideTipo = tipoFiltro === 'todos' || mov.tipo === tipoFiltro
      const coincideTexto = !q ||
        (nombreInsumo.get(mov.insumoId) || '').toLowerCase().includes(q) ||
        mov.motivo.toLowerCase().includes(q)
      return coincideTipo && coincideTexto
    })
  }, [movimientos, tipoFiltro, search, nombreInsumo])

  const stockBajo = insumos.filter((i) => i.stockActual <= i.stockMinimo).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventario"
        description={`${insumos.length} insumos registrados · ${stockBajo} con stock bajo`}
        actions={
          <>
            <button className="btn-secondary" onClick={() => setMovimientoModal(true)}>
              <ArrowDownUp className="h-4 w-4" />
              Registrar movimiento
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                setEditando(null)
                setInsumoModal(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Nuevo insumo
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="segmented" role="tablist" aria-label="Vista de inventario">
          {(['insumos', 'movimientos'] as Tab[]).map((value) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              aria-pressed={tab === value}
              role="tab"
            >
              {value}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9 sm:w-72"
              placeholder="Buscar…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {tab === 'insumos' ? (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 accent-orange-600"
                checked={soloBajo}
                onChange={(e) => setSoloBajo(e.target.checked)}
              />
              Solo stock bajo
            </label>
          ) : (
            <select className="input sm:w-48" value={tipoFiltro} onChange={(e) => setTipoFiltro(e.target.value as TipoMovimiento | 'todos')}>
              <option value="todos">Todos los tipos</option>
              <option value="entrada">Entradas</option>
              <option value="salida">Salidas</option>
              <option value="merma">Mermas</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-400">Cargando inventario…</div>
      ) : tab === 'insumos' ? (
        <div key="insumos" className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Insumo</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Mínimo</th>
                <th>Precio</th>
                <th>Proveedor</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {insumosFiltrados.map((insumo) => {
                const sinStock = insumo.stockActual <= 0
                const bajo = insumo.stockActual <= insumo.stockMinimo
                return (
                  <tr key={insumo.id} className="hover:bg-slate-50">
                    <td className="font-semibold text-slate-800">{insumo.nombre}</td>
                    <td className="text-slate-500">{insumo.categoria}</td>
                    <td className="font-medium text-slate-800">
                      {insumo.stockActual} {insumo.unidad}
                    </td>
                    <td className="text-slate-500">
                      {insumo.stockMinimo} {insumo.unidad}
                    </td>
                    <td>{formatMoney(insumo.precioUnitario)}</td>
                    <td className="text-slate-500">{insumo.proveedor}</td>
                    <td>
                      <span
                        className={`badge ${
                          sinStock
                            ? 'bg-rose-100 text-rose-700 ring-rose-200'
                            : bajo
                              ? 'bg-amber-100 text-amber-700 ring-amber-200'
                              : 'bg-emerald-100 text-emerald-700 ring-emerald-200'
                        }`}
                      >
                        {sinStock ? 'Sin stock' : bajo ? 'Stock bajo' : 'Normal'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-orange-600"
                        onClick={() => {
                          setEditando(insumo)
                          setInsumoModal(true)
                        }}
                        aria-label={`Editar ${insumo.nombre}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
              {insumosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                    {soloBajo ? 'No hay insumos con stock bajo.' : 'No se encontraron insumos.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div key="movimientos" className="table-wrap">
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
              {movimientosFiltrados.map((mov) => (
                <tr key={mov.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap text-slate-500">{formatDate(mov.fecha)}</td>
                  <td>
                    <span
                      className={`badge ${
                        mov.tipo === 'entrada'
                          ? 'bg-emerald-100 text-emerald-700 ring-emerald-200'
                          : mov.tipo === 'merma'
                            ? 'bg-rose-100 text-rose-700 ring-rose-200'
                            : 'bg-sky-100 text-sky-700 ring-sky-200'
                      }`}
                    >
                      {mov.tipo}
                    </span>
                  </td>
                  <td className="font-medium text-slate-800">
                    {nombreInsumo.get(mov.insumoId) || 'Insumo eliminado'}
                  </td>
                  <td>{mov.cantidad}</td>
                  <td className="text-slate-500">{mov.motivo}</td>
                  <td className="text-slate-500">{mov.usuarioNombre || 'Sistema'}</td>
                </tr>
              ))}
              {movimientosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                    No hay movimientos con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {stockBajo > 0 && tab === 'insumos' && (
        <div className="notice notice--warning">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{stockBajo} insumo(s) alcanzaron el stock mínimo. Considera registrar una entrada.</p>
        </div>
      )}

      <InsumoModal open={insumoModal} onClose={() => setInsumoModal(false)} insumo={editando} />
      <MovimientoModal
        open={movimientoModal}
        onClose={() => setMovimientoModal(false)}
        insumos={insumos}
        lotes={lotes}
      />
    </div>
  )
}
