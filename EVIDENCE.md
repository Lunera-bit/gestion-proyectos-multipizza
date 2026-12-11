# Evidencia visual y de funcionamiento

Capturas tomadas desde el navegador con la app conectada al proyecto Firebase **`multipizza-1`** y sesión iniciada como `admin@multipizza.local`. Todas las imágenes están en `D:\Temp\evidence\`. Las capturas `01`–`06` corresponden a la verificación funcional previa a la última pasada de interfaz.

| Archivo | Pantalla | Lo que se verifica |
| --- | --- | --- |
| `01-dashboard.png` | Panel | 4 KPIs, semáforo de stock con números reales, dona de vencimientos con porcentajes, pedidos por estado y últimos movimientos. |
| `02-inventario.png` | Inventario | 10 insumos con stock, mínimo, precio, proveedor y estado; pestañas Insumos/Movimientos. |
| `03-vencimientos.png` | Vencimientos | Orden PEPS, fechas, días restantes, colores por estado y alerta de lote vencido. |
| `04-pedidos.png` | Pedidos | Pedidos en tiempo real, KPIs, estados y botón *Nuevo pedido*. |
| `05-reportes.png` | Reportes | Filtros, KPIs, gráficos de movimientos/mermas/evolución y tabla de 14 movimientos. |
| `06-usuarios.png` | Usuarios | 5 usuarios en tiempo real, roles, permisos por módulo y estado; tolera usuarios preexistentes con rol externo. |
| `07-login-overlay-iniciando.png` | Overlay, etapa 1 | Overlay a pantalla completa con spinner y texto «Iniciando sesión…». |
| `08-login-overlay-verificando.png` | Overlay, etapa 2 | Mismo overlay con texto «Verificando usuario…» mientras se consultan permisos y datos. |
| `09-dashboard-tras-overlay.png` | Panel tras el overlay | Dashboard ya poblado al cerrar el overlay: KPIs y gráficos con datos reales. |

## Verificación adicional realizada

- **Consola del navegador:** sin errores en ningún módulo tras cargar datos reales.
- **Login:** sin textos de “MVP/demo”, campos vacíos, conmutador de contraseña e ingreso correcto con credenciales reales.
- **Pedidos:** creación probada como `admin` y como `caja`, con descuento de stock por PEPS. Los pedidos QA se eliminaron y el stock se restauró (`scripts/cleanup-pedidos-qa.ts`).
- **Roles:** `admin` ve 6 módulos; `almacén` ve Panel, Inventario, Vencimientos y Reportes; `caja` ve Panel y Pedidos. Las rutas no permitidas muestran la pantalla *Sin acceso*.
- **Gráficos:** las barras muestran valores reales (stock y cantidad de pedidos); el porcentaje aparece en tooltips y en la dona.
- **Build:** `npm run build` correcto (solo advertencia de tamaño de chunk por Recharts).
- **Datos:** `npx tsx scripts/verify.ts` → 5 usuarios, 10 insumos, 12 lotes, 14 movimientos, 4 productos, 5 pedidos, 1 configuración; claims `admin`, `almacen`, `caja` vigentes.
- **Script de roles:** `npm run set-usuario -- caja@multipizza.local caja activo` ejecutado correctamente (sin cambios de permisos).

## Despliegue en Firebase Hosting

- Publicado en **https://multipizza-1.web.app** con `npx firebase deploy --only hosting --project multipizza-1`, sin `--force`.
- Se corrigió un bug de la ruta protegida: con sesión inexistente, `loading` terminaba en `false` pero `datosListos` seguía en `false`, por lo que `/` se quedaba en el overlay «Verificando usuario…» en lugar de redirigir a `/login`. Ahora `ProtectedRoute` redirige primero si no hay usuario y solo muestra el overlay mientras falten datos del panel.
- Verificación en la URL pública: `/` sin sesión redirige a `/login`; login con `admin@multipizza.local` entra al panel con datos reales; consola sin errores.
- Nota: tras el despliegue el navegador sirvió temporalmente el bundle anterior por caché; con recarga dura / querystring se cargó el bundle nuevo y la redirección funcionó.

## Pasada de interfaz

- Se unificó la jerarquía de cabeceras y se sustituyeron las tarjetas KPI repetidas por una barra de métricas única y dividida, con cifras tabulares y estados por color.
- Se afinaron sidebar, tabla, modales, tooltips, foco, selección, scrollbar y estados hover; se eliminaron sombras decorativas y el borde lateral de los tooltips.
- El login se ajustó a una paleta cálida cuidada (terracota, crema y ámbar) después de que la versión neutra resultara demasiado blanco y negro.
- Se consolidó la carga inicial en `AuthProvider`: el overlay cubre toda la página con spinner y muestra «Iniciando sesión…» y luego «Verificando usuario…». El inicio de sesión solo termina cuando ya están listos los primeros datos reales; no se usan skeletons.
- La espera usa una lectura inicial única de las colecciones y luego mantiene suscripciones en vivo con `onSnapshot`, con un límite de 6 s para no quedar bloqueado. El panel aparece con cifras reales y el inventario con sus 10 filas desde el primer render.
- Verificación final: overlay visible en ambas etapas, dashboard con 10 insumos / 5 lotes por vencer / 2 pedidos activos, inventario con 10 filas y sin texto de carga, consola sin errores, build correcto y detector de Impeccable limpio en login a 1280×800 y 390×844.
- Se añadió una animación CSS sutil de entrada (`zoom in` con desplazamiento mínimo) para los bloques de cada módulo y para el cambio de pestañas de Inventario, con escalonado de 45 ms y respeto a `prefers-reduced-motion`. No se incorporaron GSAP ni animaciones de scroll.
- Tras ajustar el contraste del texto secundario del overlay, el detector de Impeccable quedó limpio también en `/` a 1280×800 y en login a 390×844.

Para volver a generar una captura:

1. Iniciar sesión con `admin@multipizza.local`.
2. Navegar a la ruta del módulo.
3. Esperar a que terminen de cargar los datos.
4. Capturar la pestaña (el navegador integrado requiere que la pestaña esté enfocada y visible).
