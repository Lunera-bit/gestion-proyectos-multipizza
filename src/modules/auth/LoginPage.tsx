import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Flame, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../auth/AuthProvider'
import AuthLoading from '../../components/AuthLoading'

const beneficios = [
  { nombre: 'Inventario y lotes', detalle: 'Tiempo real' },
  { nombre: 'Vencimientos', detalle: 'Control PEPS' },
  { nombre: 'Pedidos y reportes', detalle: 'Un solo lugar' },
]

export default function LoginPage() {
  const { signIn, etapa } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [verificando, setVerificando] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setVerificando(true)
    try {
      await signIn(email, password)
      toast.success('Sesión iniciada')
      navigate('/')
    } catch (error) {
      const code = (error as { code?: string }).code
      const mensaje = code === 'auth/invalid-credential'
        ? 'Correo o contraseña incorrectos.'
        : 'No se pudo iniciar sesión. Verifica tu conexión e inténtalo de nuevo.'
      setVerificando(false)
      toast.error(mensaje)
    }
  }

  return (
    <>
      <main className="flex min-h-screen items-center justify-center bg-[#e7dbcb] p-4 sm:p-6">
        <section className="grid w-full max-w-5xl overflow-hidden rounded-xl border border-[#d8c6b1] bg-[#fffaf3] shadow-[0_32px_80px_-32px_rgba(93,44,18,0.5)] md:grid-cols-2">
          <div className="hidden flex-col justify-between bg-[#7c2d12] p-10 text-white md:flex">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 ring-1 ring-inset ring-white/20">
                <Flame className="h-5 w-5 text-orange-200" />
              </span>
              <div>
                <p className="text-sm font-semibold">Multipizza</p>
                <p className="text-xs text-orange-200">Panel de operaciones</p>
              </div>
            </div>

            <div>
              <h1 className="text-[2.5rem] font-semibold leading-[1.1] tracking-[-0.04em]">
                Tu pizzería,
                <br /> bajo control.
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/80">
                Un solo lugar para registrar insumos, prevenir pérdidas por vencimiento y seguir cada
                pedido en tiempo real.
              </p>
              <ul className="mt-10 border-y border-white/20">
                {beneficios.map(({ nombre, detalle }) => (
                  <li key={nombre} className="flex items-baseline justify-between gap-4 border-b border-white/20 py-3.5 last:border-b-0">
                    <span className="text-sm text-white">{nombre}</span>
                    <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-orange-200">
                      {detalle}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-orange-100">© 2026 Multipizza · Uso interno</p>
          </div>

          <div className="flex flex-col justify-between bg-[#fffaf3] p-8 sm:p-10">
            <div>
              <div className="mb-10 flex items-center gap-3 md:hidden">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-700 text-white">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-[#5a2d16]">Multipizza</p>
                  <p className="text-[11px] text-[#8a6247]">Panel de operaciones</p>
                </div>
              </div>

              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#4a2614]">Bienvenido de nuevo</h2>
              <p className="mt-1.5 text-sm text-[#8a6247]">
                Ingresa con tu cuenta para acceder al panel.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div>
                  <label className="label text-[#7c4a2d]" htmlFor="email">Correo corporativo</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#a07b5d]" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      className="input border-[#d8c6b1] bg-white pl-10 placeholder:text-[#7f6855] focus:border-orange-700 focus:ring-orange-700/15"
                      placeholder="nombre@multipizza.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="label text-[#7c4a2d]" htmlFor="password">Contraseña</label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-[#a07b5d]" />
                    <input
                      id="password"
                      type={mostrarPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="input border-[#d8c6b1] bg-white pl-10 pr-10 placeholder:text-[#7f6855] focus:border-orange-700 focus:ring-orange-700/15"
                      placeholder="••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-2 rounded-lg p-1.5 text-[#8a6247] transition-colors hover:bg-[#f3e7d8] hover:text-[#5a2d16]"
                      onClick={() => setMostrarPassword((valor) => !valor)}
                      aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {mostrarPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button className="btn-primary w-full" disabled={verificando}>
                  {verificando ? 'Ingresando…' : 'Ingresar al panel'}
                </button>
              </form>

              <div className="mt-8 flex items-start gap-3 border-t border-[#e5d5c1] pt-5 text-xs leading-relaxed text-[#7c5a41]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" />
                <p>Acceso exclusivo para personal autorizado. Solicita credenciales al administrador.</p>
              </div>
            </div>

            <p className="mt-8 text-center text-xs text-[#8a6247] md:hidden">
              © 2026 Multipizza · Uso interno
            </p>
          </div>
        </section>
      </main>
      {verificando && <AuthLoading fase={etapa} />}
    </>
  )
}
