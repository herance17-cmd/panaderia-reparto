# Reparto Panadería — MVP

Sistema de control de reparto: inventario diario, entregas por cliente y gestión de cobros (inmediato, acumulado, punto de venta).

Ver `PROPUESTA_TECNICA.md` para la explicación completa del modelo de datos, roles y flujos.

## Estado actual

Esto es el **arranque del proyecto**, no un producto terminado:

- `supabase/schema.sql` — esquema de base de datos completo, listo para ejecutar en un proyecto Supabase (incluye permisos por rol).
- `app/repartidor/page.tsx` — prototipo funcional del flujo de entrega rápida (cliente → producto → cantidad → pago), con guardado offline real vía IndexedDB.
- `app/admin/page.tsx` — prototipo del panel de admin (resumen del día + carga de inventario).
- Los datos de ambas pantallas son de ejemplo (`_DEMO`); falta conectarlas a Supabase, que es el siguiente paso.

## Poner en marcha (desarrollo local)

1. Instalar dependencias:
   ```
   npm install
   ```
2. Crear un proyecto en [supabase.com](https://supabase.com) (capa gratuita es suficiente para empezar).
3. En el SQL Editor de Supabase, ejecutar el contenido de `supabase/schema.sql`.
4. Copiar `.env.example` a `.env.local` y rellenar con la URL y la clave `anon` de tu proyecto Supabase (Project Settings → API).
5. Arrancar en local:
   ```
   npm run dev
   ```
6. Abrir `http://localhost:3000`. Desde el iPhone, una vez desplegado (paso siguiente), se puede "Añadir a pantalla de inicio" para que funcione como app instalada.

## Desplegar

Recomendado: [Vercel](https://vercel.com) (gratuito a esta escala). Conectar el repo, añadir las mismas variables de entorno que en `.env.local`, y desplegar. Cada actualización futura del sistema se sube automáticamente.

## Próximos pasos (ver lista de tareas)

1. Conectar las pantallas a Supabase (sustituir datos `_DEMO` por consultas reales).
2. Login por PIN para repartidores y login normal para admin.
3. Cerrar el ciclo de pagos: saldo por cliente en vivo, registro de pago vía punto de venta (solo admin), liquidaciones periódicas.
4. Pruebas de campo con 1 repartidor antes de extender a los 9.
