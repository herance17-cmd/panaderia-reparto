# Actualizar a la v2.0 — con login real y datos de verdad

Esto sustituye la maqueta de la v1 por la app funcionando de verdad contra tu base de datos. Sigue estos pasos en orden, son 4 y no hace falta tocar código.

## 1. Actualizar la base de datos

1. Entra en tu proyecto de Supabase → **SQL Editor** → **New query**.
2. Abre el archivo `supabase/migration_v2.sql` de este zip, copia todo su contenido y pégalo.
3. Pulsa **Run**. Esto no borra nada de lo que ya tengas — solo añade lo nuevo (login seguro, función de registrar entregas, tabla de correcciones).

## 2. Añadir una clave nueva en Vercel

La v2 necesita una clave adicional para que el admin pueda dar de alta repartidores.

1. En Supabase, ve a **Project Settings → API Keys**.
2. Copia la clave marcada como **service_role** (pestaña "Legacy anon, service_role API keys", botón "Reveal") o la **Secret key** de la pestaña nueva (botón "Copy") — cualquiera de las dos sirve.
3. Ve a **vercel.com** → tu proyecto `panaderia-reparto` → **Settings → Environment Variables**.
4. Añade una nueva:
   - **Key**: `SUPABASE_SERVICE_ROLE_KEY`
   - **Value**: la clave que acabas de copiar
5. Guarda.

**Importante**: esta clave es distinta a la `NEXT_PUBLIC_SUPABASE_ANON_KEY` que ya tenías — no la sustituyas, añade esta como una variable nueva.

## 3. Subir el código nuevo a GitHub

1. Ve a tu repositorio en GitHub (`panaderia-reparto`).
2. **Add file → Upload files**.
3. Igual que la primera vez: abre la carpeta `panaderia-reparto` de este zip, selecciona todo lo de dentro, y arrástralo a GitHub. Va a detectar que hay archivos nuevos y archivos que ya existían (los actualiza).
4. Baja y pulsa **Commit changes**.

Vercel detecta el cambio solo y vuelve a publicar la app automáticamente (1-2 minutos). No hace falta volver a hacer nada en Vercel salvo lo del paso 2.

## 4. Crear tu acceso de administrador

1. Abre tu app (`https://tu-proyecto.vercel.app`) → **Acceso Admin**.
2. Pulsa **"¿Primera vez? Crear el primer acceso de admin"**.
3. Pon tu nombre, un email y una contraseña. Pulsa **Crear acceso**.
4. Ya estás dentro. Ese fue el único momento en el que se puede crear el primer admin — a partir de ahora se entra con **Iniciar sesión**.

## Ya puedes usarlo de verdad

Desde el panel admin: pestaña **Repartidores** para dar de alta a cada uno (te da un PIN de 6 dígitos, pásaselo solo a él), pestaña **Productos** para meter los 5 productos con su precio, pestaña **Clientes** para dar de alta bares/restaurantes, y pestaña **Inventario** cada mañana para cargar lo que lleva cada repartidor. El repartidor entra por **Acceso Repartidor**, toca su nombre y su PIN.

Lo que queda para la siguiente vuelta (v2.1): que el propio repartidor pueda cobrar una deuda acumulada de un cliente (ahora mismo solo se registra en la entrega si se paga o no en el momento), y un histórico/informe descargable. Te aviso en cuanto lo tenga.
