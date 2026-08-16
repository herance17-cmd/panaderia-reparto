# Cómo hacerlo real — guía paso a paso

Para que esto deje de ser una demo y se convierta en algo que Antonio, Marta o Javier puedan abrir en su móvil de verdad, hacen falta dos servicios gratuitos (a esta escala no tienen coste):

- **Supabase** → la base de datos (dónde se guardan repartidores, clientes, entregas, pagos).
- **Vercel** → el sitio en internet donde vive la app, con una dirección tipo `https://reparto-boutiquedelpan.vercel.app` que se puede abrir desde cualquier móvil y "añadir a pantalla de inicio" como si fuera una app.

Hay dos formas de hacerlo:

## Opción A — Lo hago yo directamente (recomendado)

Te acabo de sugerir conectar las integraciones de **Supabase** y **Vercel** a esta conversación. Si las conectas (login rápido con tu cuenta, un par de clics), yo puedo:

1. Crear el proyecto de Supabase y ejecutar el esquema de base de datos.
2. Crear el proyecto en Vercel y desplegar la app con la conexión ya hecha.
3. Darte el enlace final para abrir en el iPhone del admin y en los móviles de los repartidores.

Es el camino más rápido y evita que tengas que copiar claves a mano.

## Opción B — Lo haces tú manualmente

Si prefieres no conectar nada todavía, estos son los pasos con el zip que te acabo de enviar:

1. **Crear cuenta en [supabase.com](https://supabase.com)** (gratis) → "New project". Elige nombre, por ejemplo `boutique-del-pan-reparto`, y una contraseña de base de datos (guárdala).
2. Dentro del proyecto, ve a **SQL Editor** → pega el contenido del archivo `supabase/schema.sql` del zip → Run. Esto crea todas las tablas y los permisos por rol.
3. Ve a **Project Settings → API** y copia la `Project URL` y la clave `anon public`.
4. **Crear cuenta en [github.com](https://github.com)** (gratis) si no tienes → crea un repositorio nuevo (puede ser privado) → arrastra ahí dentro todos los archivos del zip descomprimido (botón "Add file → Upload files").
5. **Crear cuenta en [vercel.com](https://vercel.com)** (gratis, puedes entrar con tu cuenta de GitHub) → "Add New → Project" → selecciona el repositorio que acabas de subir.
6. En la configuración del proyecto en Vercel, añade dos variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL` = la Project URL de Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = la clave anon de Supabase
7. Pulsa **Deploy**. En 1-2 minutos tendrás una URL pública.
8. Abre esa URL en el iPhone (Safari) → botón compartir → **"Añadir a pantalla de inicio"**. Se instala como una app con su icono.

## Después de esto

Con la base de datos y el despliegue ya funcionando, lo que queda (login por PIN, conectar las pantallas a datos reales en vez de datos de ejemplo, saldos en vivo) lo seguimos construyendo aquí y cada cambio se actualiza solo en esa misma URL — no hace falta reinstalar nada en los móviles.
