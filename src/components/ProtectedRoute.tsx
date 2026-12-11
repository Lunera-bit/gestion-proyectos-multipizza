import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import AuthLoading from './AuthLoading'

type Props = {
  children: ReactNode
  permission?: string
}

export default function ProtectedRoute({ children, permission }: Props) {
  const { user, loading, datosListos, can } = useAuth()

  if (loading) return <AuthLoading />

  if (!user) return <Navigate to="/login" replace />

  if (!datosListos) return <AuthLoading />

  if (permission && !can(permission)) {
    return (
      <div className="card mx-auto mt-16 max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-4 text-lg font-bold text-slate-900">Sin acceso</h1>
        <p className="mt-2 text-sm text-slate-500">
          Tu rol no tiene permiso para ingresar a este módulo.
        </p>
      </div>
    )
  }

  return <>{children}</>
}
