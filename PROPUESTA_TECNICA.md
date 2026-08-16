# Sistema de Control de Reparto — Propuesta Técnica

## 1. Contexto y objetivo

Sistema para controlar el reparto diario de pan y productos de panadería: qué carga cada repartidor, qué entrega a cada cliente, qué devuelve, y cómo y cuándo se cobra cada entrega. Prioridad absoluta: **rapidez de uso en campo** (botones grandes, mínimos toques) y **trazabilidad total** (quién registró qué, cuándo, y quién puede modificarlo).

Escala objetivo: 9 repartidores, 2-3 sesiones de admin simultáneas (nave + iPhone), diseñado para crecer sin rehacer nada.

## 2. Roles y permisos

**Admin** (nave de producción, PC + iPhone, 2-3 sesiones simultáneas)
- Único rol que puede **editar o corregir** cualquier registro ya creado.
- Da de alta/baja repartidores, clientes y productos, y fija precios.
- Carga el inventario diario de cada repartidor.
- Puede registrar entregas y pagos igual que un repartidor.
- Es el **único** que puede registrar pagos llegados vía **punto de venta / albarán**.

**Repartidor** (smartphone individual, una sesión por repartidor)
- Ve solo su inventario del día y sus clientes.
- Registra entregas (cliente, producto, cantidad) y pagos de tipo inmediato o acumulado.
- No puede editar ni borrar un registro una vez creado (si hay un error, lo marca para revisión del admin).
- No tiene acceso a pagos vía punto de venta/albarán.

## 3. Modelo de pagos (el núcleo del sistema)

Cada entrega a un cliente genera un importe pendiente. Ese importe se salda por una de **tres vías**:

1. **Pago inmediato al repartidor** — el cliente paga en el momento de la entrega (efectivo/tarjeta). Lo registra el repartidor (o el admin).
2. **Pago acumulado al repartidor** — el cliente no paga en el momento; el importe queda "a cuenta" y se acumula. Cuando el cliente liquida (al cabo de días/semanas), el repartidor lo registra como cobrado. Periódicamente el repartidor liquida ese efectivo acumulado con el admin (cierre de caja del repartidor).
3. **Pago en punto de venta** — el cliente paga directamente en una panadería/punto de venta cercano (que **no** forma parte de este sistema). Ese punto de venta envía un albarán de pago a la nave central, y **solo el admin** registra esa confirmación en el sistema, saldando la deuda del cliente.

Cada cliente mantiene un **saldo pendiente** visible en todo momento. El sistema debe distinguir claramente "entregado", "cobrado" y "pendiente de cobro", y por qué vía se cobró cada importe.

## 4. Modelo de datos (entidades principales)

| Entidad | Campos clave |
|---|---|
| `repartidores` | id, nombre, teléfono, pin_acceso, activo |
| `clientes` | id, nombre, tipo (bar/restaurante/otro), dirección, repartidor_habitual_id, activo |
| `productos` | id, nombre, unidad (ud — kg en fase 2), precio_actual |
| `inventario_diario` | id, fecha, repartidor_id, producto_id, cantidad_cargada |
| `entregas` | id, fecha, hora, repartidor_id, cliente_id, producto_id, cantidad, precio_aplicado, importe, registrado_por |
| `devoluciones` | id, fecha, repartidor_id, producto_id, cantidad_devuelta |
| `pagos` | id, cliente_id, entrega_id (opcional), tipo (inmediato/acumulado/punto_venta), importe, fecha, registrado_por, referencia_albaran (si aplica) |
| `liquidaciones_repartidor` | id, repartidor_id, periodo_inicio, periodo_fin, total_entregado, total_cobrado_efectivo, fecha_cierre |

Productos MVP: barra de pan, veneciana, magdalena, empanada, empanadilla (unidad = pieza; precio por kg queda para fase 2, como indicaste).

## 5. Flujos de uso

**Mañana (admin):** carga el inventario del día por repartidor → cada repartidor ve en su móvil exactamente lo que lleva.

**Durante el reparto (repartidor):** por cada parada → toca cliente → toca producto → indica cantidad → confirma. El inventario disponible del repartidor se descuenta en vivo (o al sincronizar si está offline). Si cobra en el momento, marca "pagado"; si no, queda "a cuenta".

**Fin de jornada (repartidor):** registra lo que devuelve de cada producto. El admin puede verificar/corregir.

**Cuando llega un albarán de un punto de venta (admin):** el admin busca el cliente y registra el pago, saldando su deuda.

**Liquidación periódica:** el admin cierra el período (semanal/mensual, configurable) con cada repartidor y registra el efectivo acumulado entregado.

## 6. Stack técnico recomendado

- **Frontend:** Next.js (React + TypeScript) como **PWA instalable** — un único código que funciona igual en PC (navegador) y en iPhone/Android (icono en pantalla de inicio, pantalla completa, sin pasar por App Store).
- **Backend/BD:** Supabase (PostgreSQL + Auth + Row Level Security + Realtime). Permite reglas de permisos por rol directamente en la base de datos (un repartidor físicamente no puede tocar lo que no le corresponde, ni desde la app ni saltándosela).
- **Offline:** cola local (IndexedDB) que guarda entregas/pagos sin conexión y sincroniza automáticamente al recuperar señal — encaja con la conectividad mixta que describiste.
- **Autenticación:** PIN numérico rápido para repartidores (login en 2 toques), email/contraseña para admin.
- **Hosting:** Vercel (frontend) + Supabase Cloud (backend). Coste inicial muy bajo o gratuito a esta escala, con camino claro de escalado si crecéis más allá de 9 repartidores.

## 7. Alcance MVP (fase 1) vs. Fase 2

**Fase 1 (ahora):**
Productos base por unidad, gestión de repartidores/clientes, inventario diario, registro de entregas con botones rápidos, los 3 canales de pago, saldo por cliente, devoluciones, resumen diario para el admin, login por rol, modo offline básico.

**Fase 2 (después, ya anticipado por ti):**
Registro por peso/kg, liquidaciones periódicas automatizadas, informes y exportación (Excel/PDF), notificaciones de saldos pendientes, historial y analítica.

---

*Este documento es la base de trabajo. Cualquier ajuste sobre este modelo es más barato hacerlo ahora que una vez construido el sistema — revísalo con calma.*
