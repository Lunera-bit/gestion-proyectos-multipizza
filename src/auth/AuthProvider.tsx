import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { collection, doc, getDoc, getDocs, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { PERMISOS } from '../lib/constants'
import type {
  ConfigAlertas,
  Insumo,
  Lote,
  Movimiento,
  Pedido,
  Producto,
  Role,
  UsuarioApp,
} from '../types'

export type AuthStage = 'iniciando' | 'verificando'

type DatosApp = {
  insumos: Insumo[]
  lotes: Lote[]
  movimientos: Movimiento[]
  pedidos: Pedido[]
  productos: Producto[]
  configAlertas: ConfigAlertas | null
  usuarios: UsuarioApp[]
  datosListos: boolean
}

type AuthContextValue = DatosApp & {
  user: User | null
  perfil: UsuarioApp | null
  role: Role | null
  loading: boolean
  etapa: AuthStage
  signIn: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  can: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const esperar = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [perfil, setPerfil] = useState<UsuarioApp | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const [etapa, setEtapa] = useState<AuthStage>('verificando')

  const [insumos, setInsumos] = useState<Insumo[]>([])
  const [lotes, setLotes] = useState<Lote[]>([])
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [configAlertas, setConfigAlertas] = useState<ConfigAlertas | null>(null)
  const [usuarios, setUsuarios] = useState<UsuarioApp[]>([])
  const [datosListos, setDatosListos] = useState(false)

  const sesionPendiente = useRef<{
    resolve: () => void
    reject: (error: unknown) => void
  } | null>(null)
  const unsubDatos = useRef<(() => void) | null>(null)

  function vaciarDatos() {
    setInsumos([])
    setLotes([])
    setMovimientos([])
    setPedidos([])
    setProductos([])
    setConfigAlertas(null)
    setUsuarios([])
    setDatosListos(false)
  }

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      unsubDatos.current?.()
      unsubDatos.current = null

      if (!firebaseUser) {
        setUser(null)
        setPerfil(null)
        setRole(null)
        setEtapa('verificando')
        vaciarDatos()
        sesionPendiente.current?.resolve()
        sesionPendiente.current = null
        setLoading(false)
        return
      }

      setUser(firebaseUser)
      setEtapa('verificando')
      setLoading(true)
      vaciarDatos()

      let rolFinal: Role | null = null
      try {
        const snap = await getDoc(doc(db, 'usuarios', firebaseUser.uid))
        if (snap.exists()) {
          const data = snap.data() as UsuarioApp
          setPerfil(data)
          rolFinal = data.rol
        } else {
          const token = await firebaseUser.getIdTokenResult()
          rolFinal = (token.claims.role as Role) || null
          setPerfil({
            uid: firebaseUser.uid,
            nombre: firebaseUser.displayName || firebaseUser.email || 'Usuario',
            email: firebaseUser.email || '',
            rol: rolFinal || 'caja',
            activo: true,
          })
        }
      } catch {
        setPerfil(null)
        rolFinal = null
      }
      setRole(rolFinal)

      try {
        const datos = await Promise.race([
          Promise.all([
            getDocs(collection(db, 'insumos')),
            getDocs(collection(db, 'lotes')),
            getDocs(collection(db, 'movimientos')),
            getDocs(collection(db, 'pedidos')),
            getDocs(collection(db, 'productos')),
            getDoc(doc(db, 'configAlertas', 'general')),
            rolFinal === 'admin' ? getDocs(collection(db, 'usuarios')) : Promise.resolve(null),
          ]),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
        ])

        if (datos) {
          const [snapInsumos, snapLotes, snapMovimientos, snapPedidos, snapProductos, snapConfig, snapUsuarios] = datos
          setInsumos(snapInsumos.docs.map((d) => ({ id: d.id, ...d.data() }) as Insumo))
          setLotes(snapLotes.docs.map((d) => ({ id: d.id, ...d.data() }) as Lote))
          setMovimientos(
            snapMovimientos.docs
              .map((d) => ({ id: d.id, ...d.data() }) as Movimiento)
              .sort((a, b) => (b.fecha?.toMillis?.() ?? 0) - (a.fecha?.toMillis?.() ?? 0))
          )
          setPedidos(snapPedidos.docs.map((d) => ({ id: d.id, ...d.data() }) as Pedido))
          setProductos(snapProductos.docs.map((d) => ({ id: d.id, ...d.data() }) as Producto))
          setConfigAlertas(snapConfig.exists() ? (snapConfig.data() as ConfigAlertas) : null)
          if (snapUsuarios) {
            setUsuarios(
              snapUsuarios.docs.map((d) => ({ uid: d.id, ...d.data() }) as UsuarioApp)
            )
          }
        }
      } catch {
        // Si falla alguna lectura inicial, se continúa con el estado vacío y las suscripciones en vivo.
      }

      setDatosListos(true)
      setLoading(false)
      sesionPendiente.current?.resolve()
      sesionPendiente.current = null

      const unsubs: Array<() => void> = []
      unsubs.push(
        onSnapshot(collection(db, 'insumos'), (snap) => {
          setInsumos(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Insumo))
        })
      )
      unsubs.push(
        onSnapshot(collection(db, 'lotes'), (snap) => {
          setLotes(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Lote))
        })
      )
      unsubs.push(
        onSnapshot(collection(db, 'movimientos'), (snap) => {
          setMovimientos(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }) as Movimiento)
              .sort((a, b) => (b.fecha?.toMillis?.() ?? 0) - (a.fecha?.toMillis?.() ?? 0))
          )
        })
      )
      unsubs.push(
        onSnapshot(collection(db, 'pedidos'), (snap) => {
          setPedidos(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Pedido))
        })
      )
      unsubs.push(
        onSnapshot(collection(db, 'productos'), (snap) => {
          setProductos(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Producto))
        })
      )
      unsubs.push(
        onSnapshot(doc(db, 'configAlertas', 'general'), (snap) => {
          setConfigAlertas(snap.exists() ? (snap.data() as ConfigAlertas) : null)
        })
      )
      if (rolFinal === 'admin') {
        unsubs.push(
          onSnapshot(collection(db, 'usuarios'), (snap) => {
            setUsuarios(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as UsuarioApp))
          })
        )
      }
      unsubDatos.current = () => unsubs.forEach((unsubscribe) => unsubscribe())
    })
  }, [])

  const value: AuthContextValue = {
    user,
    perfil,
    role,
    loading,
    etapa,
    insumos,
    lotes,
    movimientos,
    pedidos,
    productos,
    configAlertas,
    usuarios,
    datosListos,
    signIn: async (email, password) => {
      const inicio = Date.now()
      setEtapa('iniciando')
      setLoading(true)
      setDatosListos(false)

      const promesa = new Promise<void>((resolve, reject) => {
        sesionPendiente.current = { resolve, reject }
      })

      try {
        await signInWithEmailAndPassword(auth, email, password)
        setEtapa('verificando')

        const minimoPrimeraEtapa = 380 - (Date.now() - inicio)
        if (minimoPrimeraEtapa > 0) await esperar(minimoPrimeraEtapa)

        await promesa

        const minimoTotal = 900 - (Date.now() - inicio)
        if (minimoTotal > 0) await esperar(minimoTotal)
      } catch (error) {
        sesionPendiente.current = null
        setEtapa('verificando')
        setLoading(false)
        throw error
      }
    },
    logout: async () => {
      sesionPendiente.current = null
      setEtapa('verificando')
      await signOut(auth)
    },
    can: (permission) => {
      if (!role) return false
      return PERMISOS[role]?.includes(permission) ?? false
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
