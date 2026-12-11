# Manual de usuario — Multipizza POS/ERP (MVP)

Guía rápida para el uso diario del sistema. Todos los datos se leen en tiempo real desde Firebase.

## 1. Ingresar

1. Abre `http://127.0.0.1:5173` (o la URL publicada).
2. Escribe tu correo y contraseña. Usuarios demo: `admin@`, `almacen@` o `caja@multipizza.local`, contraseña `Multipizza2026!`.
3. El menú lateral muestra solo los módulos permitidos para tu rol.

## 2. Panel

Es la pantalla de entrada. Muestra cuatro KPIs cliqueables: insumos registrados, stock bajo, lotes por vencer y pedidos activos.

Gráficos:

- **Semáforo de stock:** barras con el stock real de los 8 insumos más críticos. Verde = normal, ámbar = stock bajo, rojo = sin stock. La barra gris marca el mínimo. Pasa el cursor para ver stock, mínimo y porcentaje.
- **Estado de lotes:** dona con la proporción de lotes vigentes, por vencer y vencidos (porcentajes visibles).
- **Pedidos por estado:** barras con la cantidad real de pedidos pendientes, en preparación, completados y cancelados. El porcentaje está en el tooltip.
- **Últimos movimientos:** entradas, salidas y mermas recientes.

## 3. Inventario

- Pestaña **Insumos**: tabla con stock, mínimo, precio, proveedor y estado. Botón *Nuevo insumo* para dar de alta.
- Pestaña **Movimientos**: registro de entradas, salidas y mermas. El selector *Solo stock bajo* filtra la tabla.
- Al registrar un movimiento se elige insumo, lote, cantidad y motivo. Las salidas y mermas descuentan stock por **PEPS** (primero el lote más antiguo) yactualizan el stock del insumo en una sola operación.

## 4. Vencimientos

- KPIs: lotes vencidos, por vencer (según `configAlertas`, 3 días por defecto), vigentes y valor en riesgo.
- La tabla muestra el **orden PEPS** de cada lote, fechas, días restantes, stock, costo y estado con colores.
- Filtros: búsqueda, insumo, estado y casilla *Incluir agotados*.
- Si hay lotes vencidos con stock, regístralos como **merma** desde Inventario para que no se consuman.

## 5. Pedidos

- *Nuevo pedido*: cliente o referencia, tipo (mostrador/delivery/mesa), productos y cantidades, notas opcionales.
- Al registrar, el sistema calcula los ingredientes, verifica stock y descuenta los lotes por PEPS. Si falta stock, muestra un error y no guarda nada.
- El listado es en tiempo real. En la columna de acciones puedes cambiar el estado (pendiente → preparación → completado/cancelado) y ver el detalle con ingredientes y total.
- El código se genera automáticamente (`MP-001`, `MP-002`, …).

## 6. Reportes

- Filtros por rango de fechas, tipo de movimiento, insumo y texto del motivo. Botón *Limpiar filtros*.
- KPIs: total de movimientos, entradas, salidas, mermas y valor de mermas.
- Gráficos: movimientos por tipo, mermas por insumo y evolución diaria.
- Tabla detallada y botón *Exportar CSV* con los datos filtrados.

## 7. Usuarios y roles

- La tabla muestra nombre, correo, rol, módulos permitidos y estado. No se modifica nada desde el navegador.
- *Gestionar* abre un modal: elige el nuevo rol y el estado, y copia el comando que debe ejecutarse en la terminal del proyecto:

  ```powershell
  npm run set-usuario -- caja@multipizza.local almacen activo
  ```

- Tras ejecutarlo, el usuario cierra sesión y vuelve a entrar para refrescar permisos.
- Usuarios con roles fuera del MVP (por ejemplo `delivery`) aparecen marcados como "Rol externo · sin acceso al panel" y no se alteran.

## Matriz de permisos

| Módulo | Admin | Almacén | Caja |
| --- | :---: | :---: | :---: |
| Panel | ✅ | ✅ | ✅ |
| Inventario | ✅ | ✅ | — |
| Vencimientos | ✅ | ✅ | — |
| Pedidos | ✅ | — | ✅ |
| Reportes | ✅ | ✅ | — |
| Usuarios | ✅ | — | — |

## Problemas comunes

- **"Sin acceso"**: tu rol no incluye ese módulo; pide el cambio con el script de Admin SDK.
- **Stock insuficiente al crear un pedido**: revisa el insumo en Inventario y registra una entrada.
- **El panel no muestra datos**: comprueba que `.env.local` apunte a `multipizza-1` y que Firebase esté accesible.
