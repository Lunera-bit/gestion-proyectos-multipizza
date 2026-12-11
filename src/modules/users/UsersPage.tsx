import { useMemo, useState } from 'react'
import { Copy, KeyRound, Search } from 'lucide-react'
import { toast } from 'sonner'
import MetricBar, { type MetricItem } from '../../components/MetricBar'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../auth/AuthProvider'
import { PERMISOS, ROLES } from '../../lib/constants'
import { formatDateTime } from '../../lib/format'
import type { Role, UsuarioApp } from '../../types'

const CLASES_ROL: Record<Role, string> = {
  admin: 'bg-violet-100 text-violet-700 ring-violet-200',
  almacen: 'bg-sky-100 text-sky-700 ring-sky-200',
  caja: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
}

const ETIQUETAS_PERMISO: Record<string, string> = {
  dashboard: 'Panel',
  inventario: 'Inventario',
  vencimientos: 'Vencimientos',
  pedidos: 'Pedidos',
  reportes: 'Reportes',
  usuarios: 'Usuarios',
}

function esRol(valor: string): valor is Role {
  return Object.prototype.hasOwnProperty.call(ROLES, valor)
}

function nombreUsuario(usuario: UsuarioApp): string {
  return usuario.nombre || usuario.email || 'Sin nombre'
}

function estaActivo(usuario: UsuarioApp): boolean {
  return usuario.activo !== false
}

export default function UsersPage() {
  const { usuarios, datosListos } = useAuth()
  const [search, setSearch] = useState('')
  const [seleccionado, setSeleccionado] = useState<UsuarioApp | null>(null)
  const [nuevoRol, setNuevoRol] = useState<Role>('caja')
  const [nuevoEstado, setNuevoEstado] = useState<'activo' | 'inactivo'>('activo')

  const filtrados = useMemo(() => {
    const ordenados = [...usuarios].sort((a, b) => nombreUsuario(a).localeCompare(nombreUsuario(b)))
    const q = search.trim().toLowerCase()
    if (!q) return ordenados
    return ordenados.filter(
      (u) =>
        nombreUsuario(u).toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (esRol(u.rol) ? ROLES[u.rol] : u.rol).toLowerCase().includes(q)
    )
  }, [usuarios, search])

  const kpis = useMemo(
    () => ({
      total: usuarios.length,
      activos: usuarios.filter(estaActivo).length,
      inactivos: usuarios.filter((u) => !estaActivo(u)).length,
      admins: usuarios.filter((u) => u.rol === 'admin').length,
    }),
    [usuarios]
  )

  function abrirGestion(usuario: UsuarioApp) {
    setSeleccionado(usuario)
    setNuevoRol(esRol(usuario.rol) ? usuario.rol : 'caja')
    setNuevoEstado(estaActivo(usuario) ? 'activo' : 'inactivo')
  }

  const comando = seleccionado
    ? `npm run set-usuario -- ${seleccionado.email} ${nuevoRol} ${nuevoEstado}`
    : ''

  async function copiarComando() {
    try {
      await navigator.clipboard.writeText(comando)
      toast.success('Comando copiado')
    } catch {
      toast.error('No se pudo copiar; selecciona el texto manualmente')
    }
  }

  const metricas: MetricItem[] = [
    { label: 'Usuarios', value: kpis.total, tone: 'brand' },
    { label: 'Activos', value: kpis.activos, tone: 'success' },
    { label: 'Inactivos', value: kpis.inactivos, tone: 'alert' },
    { label: 'Administradores', value: kpis.admins, tone: 'violet' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios y roles"
        description="Accesos en tiempo real · los roles se guardan como custom claims en Firebase Auth."
      />

      <MetricBar items={metricas} />

      <div className="notice notice--info">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Seguridad:</strong> el navegador nunca puede cambiar los permisos de otro usuario.
          Para cambiar un rol o desactivar un acceso se usa el script de Admin SDK; el documento de
          Firestore queda sincronizado automáticamente.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          className="input pl-9"
          placeholder="Buscar por nombre, correo o rol…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {!datosListos ? (
        <div className="card p-10 text-center text-sm text-slate-400">Cargando usuarios…</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Módulos permitidos</th>
                <th>Estado</th>
                <th>Actualizado</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((usuario) => {
                const rolValido = esRol(usuario.rol)
                const activo = estaActivo(usuario)
                return (
                  <tr key={usuario.uid} className="hover:bg-slate-50">
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700">
                          {nombreUsuario(usuario).charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-800">{nombreUsuario(usuario)}</p>
                          <p className="text-xs text-slate-500">{usuario.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${rolValido ? CLASES_ROL[usuario.rol] : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                        {rolValido ? ROLES[usuario.rol] : String(usuario.rol)}
                      </span>
                    </td>
                    <td>
                      {rolValido ? (
                        <div className="flex flex-wrap gap-1">
                          {PERMISOS[usuario.rol].map((permiso) => (
                            <span key={permiso} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                              {ETIQUETAS_PERMISO[permiso] || permiso}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Rol externo · sin acceso al panel</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          activo
                            ? 'bg-emerald-100 text-emerald-700 ring-emerald-200'
                            : 'bg-rose-100 text-rose-700 ring-rose-200'
                        }`}
                      >
                        {activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-slate-500">
                      {formatDateTime(usuario.updatedAt)}
                    </td>
                    <td>
                      <button
                        className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                        onClick={() => abrirGestion(usuario)}
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                )
              })}
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                    No hay usuarios con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!seleccionado}
        onClose={() => setSeleccionado(null)}
        title="Gestionar acceso"
        description={seleccionado ? `${seleccionado.nombre} · ${seleccionado.email}` : ''}
      >
        {seleccionado && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="rol">Nuevo rol</label>
                <select
                  id="rol"
                  className="input"
                  value={nuevoRol}
                  onChange={(e) => setNuevoRol(e.target.value as Role)}
                >
                  {(Object.keys(ROLES) as Role[]).map((rol) => (
                    <option key={rol} value={rol}>{ROLES[rol]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="estado">Estado</label>
                <select
                  id="estado"
                  className="input"
                  value={nuevoEstado}
                  onChange={(e) => setNuevoEstado(e.target.value as 'activo' | 'inactivo')}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <p className="font-semibold">Aplicar desde la terminal del proyecto</p>
              <p className="mt-1 text-xs">
                Este comando actualiza el custom claim, el estado en Firebase Auth y el documento de
                Firestore en una sola operación.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-amber-200">
                  {comando}
                </code>
                <button
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  onClick={copiarComando}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Después de ejecutarlo, el usuario debe cerrar sesión y volver a ingresar para que se
              refresquen sus permisos.
            </p>

            <div className="flex justify-end pt-1">
              <button className="btn-secondary" onClick={() => setSeleccionado(null)}>Cerrar</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
