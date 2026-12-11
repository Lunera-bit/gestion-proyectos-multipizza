import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Boxes,
  CalendarClock,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../auth/AuthProvider'
import { ROLES } from '../lib/constants'

const navItems = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, permission: 'dashboard', end: true },
  { to: '/inventario', label: 'Inventario', icon: Boxes, permission: 'inventario' },
  { to: '/vencimientos', label: 'Vencimientos', icon: CalendarClock, permission: 'vencimientos' },
  { to: '/pedidos', label: 'Pedidos', icon: ShoppingCart, permission: 'pedidos' },
  { to: '/reportes', label: 'Reportes', icon: BarChart3, permission: 'reportes' },
  { to: '/usuarios', label: 'Usuarios', icon: Users, permission: 'usuarios' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { perfil, role, can, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  const items = navItems.filter((item) => can(item.permission))
  const currentLabel = items.find((item) => item.to === pathname)?.label || 'Panel'

  async function handleLogout() {
    await logout()
    toast.success('Sesión cerrada')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#f5f4f1] lg:flex">
      {open && (
        <button
          className="fixed inset-0 z-30 bg-slate-950/55 lg:hidden"
          aria-label="Cerrar menú"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[17rem] flex-col border-r border-white/5 bg-[#171613] text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 shadow-[0_1px_2px_rgba(0,0,0,0.3),0_10px_24px_-14px_rgba(249,115,22,0.9)]">
              <Flame className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">Multipizza</p>
              <p className="text-[11px] text-white/45">Panel de operaciones</p>
            </div>
          </div>
          <button
            className="rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-6">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/[0.08] text-white ring-1 ring-inset ring-white/10'
                    : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-orange-400' : 'text-white/45'}`} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-lg bg-white/[0.04] px-3 py-2.5 ring-1 ring-inset ring-white/5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-xs font-bold text-orange-300">
              {(perfil?.nombre || 'U').charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{perfil?.nombre || 'Usuario'}</p>
              <p className="text-[11px] text-white/45">{role ? ROLES[role] : 'Sin rol'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-[#f5f4f1] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-200/70 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden font-medium text-slate-500 sm:inline">Multipizza</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="font-semibold text-slate-800">{currentLabel}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            En línea
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <div key={pathname} className="page-enter">{children}</div>
        </main>
      </div>
    </div>
  )
}
