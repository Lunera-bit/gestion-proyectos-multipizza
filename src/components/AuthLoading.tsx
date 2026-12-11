import { Flame } from 'lucide-react'
import type { AuthStage } from '../auth/AuthProvider'

type Props = {
  fase?: AuthStage
}

export default function AuthLoading({ fase = 'verificando' }: Props) {
  const titulo = fase === 'iniciando' ? 'Iniciando sesión…' : 'Verificando usuario…'
  const detalle = fase === 'iniciando'
    ? 'Validando tus credenciales.'
    : 'Consultando permisos y datos del panel.'

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#e7dbcb] p-6"
      role="status"
      aria-live="polite"
      aria-label={titulo}
    >
      <div className="w-full max-w-sm text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-orange-700 text-white shadow-[0_1px_2px_rgba(93,44,18,0.3),0_14px_32px_-18px_rgba(194,65,12,0.9)]">
          <Flame className="h-6 w-6" />
        </span>
        <span className="mx-auto mt-8 flex h-9 w-9 animate-spin rounded-full border-2 border-orange-200 border-t-orange-700" />
        <p className="mt-5 text-sm font-semibold text-[#4a2614]">{titulo}</p>
        <p className="mt-1.5 text-xs text-[#6b452e]">{detalle}</p>
      </div>
    </div>
  )
}
