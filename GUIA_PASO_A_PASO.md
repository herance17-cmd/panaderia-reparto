# Guía paso a paso — para hacerlo tú mismo, sin saber de programación

No hace falta que entiendas nada de lo que hay dentro del código. Solo tienes que ir haciendo clic donde te digo, en orden. Calcula unos 20-30 minutos tranquilos. Si te atascas en cualquier punto, dime exactamente en qué paso estás y qué ves en la pantalla, y seguimos desde ahí.

Vas a usar 2 páginas web, las dos gratuitas: **Supabase** (donde vive la información: repartidores, clientes, entregas, pagos) y **Vercel** (donde vive la app, con una dirección web que se abre desde cualquier móvil).

---

## FASE 1 — Descomprimir el archivo que te envié

1. Busca en tus descargas el archivo `panaderia-reparto-mvp.zip`.
2. Haz doble clic sobre él. Se creará una carpeta llamada `panaderia-reparto` con todo dentro.
3. Dejas esa carpeta ahí, la vamos a necesitar en la FASE 5.

---

## FASE 2 — Crear la base de datos (Supabase)

1. Ve a **[supabase.com](https://supabase.com)** en tu navegador.
2. Arriba a la derecha, pulsa **"Start your project"**.
3. Regístrate con tu email de Gmail (`clarasalud.app@gmail.com`) — es lo más simple, un par de clics y ya está.
4. Cuando entres, verás un botón verde **"New Project"**. Púlsalo.
5. Si te pregunta por una organización, elige la que aparece por defecto (o "Personal").
6. Rellena el formulario:
   - **Name**: escribe `boutique-del-pan-reparto`
   - **Database Password**: pon una contraseña segura y **apúntala en algún sitio** (la vamos a necesitar solo si en el futuro necesitas entrar directamente a la base de datos, así que no la pierdas, pero para lo de hoy no hace falta usarla).
   - **Region**: elige la que esté más cerca de España (por ejemplo, alguna que ponga "West Europe").
7. Deja el plan gratuito seleccionado (aparece por defecto) y pulsa **"Create new project"**.
8. Espera 1-2 minutos mientras se crea. No cierres la pestaña. Cuando termine, verás el panel principal de Supabase con un menú a la izquierda.

---

## FASE 3 — Crear las tablas (el "esqueleto" de la información)

1. En el menú de la izquierda, busca el icono que pone **"SQL Editor"** (parece una hoja con `</>`) y haz clic.
2. Pulsa el botón **"New query"**.
3. Ahora abre, en tu ordenador, el archivo `supabase/schema.sql` que está dentro de la carpeta `panaderia-reparto` que descomprimiste en la FASE 1. Ábrelo con el Bloc de notas, TextEdit, o cualquier editor de texto simple.
4. Selecciona todo el contenido de ese archivo (Ctrl+A o Cmd+A) y cópialo (Ctrl+C o Cmd+C).
5. Vuelve a la pestaña de Supabase, haz clic dentro del recuadro grande vacío (el editor) y pega (Ctrl+V o Cmd+V).
6. Pulsa el botón verde **"Run"** (o **Ctrl+Enter** / **Cmd+Enter**).
7. Abajo debería aparecer un mensaje de éxito ("Success. No rows returned" o similar). Eso significa que ya se han creado todas las tablas: repartidores, clientes, productos, entregas, pagos, etc.

Si aparece algo en rojo (un error), copia el texto exacto del error y me lo pegas aquí — no sigas hasta que lo resolvamos.

---

## FASE 4 — Copiar las dos claves que necesitarás más adelante

1. En el menú de la izquierda de Supabase, busca el icono de engranaje **"Project Settings"** (abajo del todo).
2. Dentro, pulsa **"API"** (o **"API Keys"**).
3. Vas a ver dos datos que necesitas guardar en un documento de texto aparte, para tenerlos a mano en la FASE 7:
   - **Project URL** — algo como `https://xxxxxxx.supabase.co`
   - **anon public** (clave larga de letras y números)
4. Copia los dos valores y pégalos en un Bloc de notas temporal en tu ordenador, con una etiqueta al lado de cada uno para no confundirlos.

---

## FASE 5 — Subir el código a GitHub

GitHub es simplemente el lugar donde vas a "guardar" el código para que Vercel pueda leerlo y publicarlo.

1. Ve a **[github.com](https://github.com)** y crea una cuenta gratuita (botón **"Sign up"**) si no tienes una. Puedes usar el mismo email.
2. Ya dentro, pulsa el icono **"+"** de arriba a la derecha → **"New repository"**.
3. En **"Repository name"** escribe: `panaderia-reparto`
4. Dejas todo lo demás como está (puedes marcarlo como **Private** si prefieres que nadie más lo vea) y pulsas el botón verde **"Create repository"**.
5. En la pantalla siguiente, busca el enlace que dice algo como **"uploading an existing file"** (o ve al menú **"Add file"** → **"Upload files"**).
6. Abre en tu ordenador la carpeta `panaderia-reparto` que descomprimiste, selecciona **todo lo que hay dentro** (no la carpeta en sí, sino todos los archivos y carpetas de dentro: `app`, `lib`, `public`, `supabase`, `package.json`, etc.) y arrástralo todo a la zona de subida de GitHub.
7. Espera a que termine de cargar (verás una lista con todos los archivos).
8. Abajo, en el recuadro de mensaje, escribe algo como `Primera versión` y pulsa **"Commit changes"** (o **"Propose changes"**).

Ya tienes el código guardado en GitHub.

---

## FASE 6 — Publicar la app (Vercel)

1. Ve a **[vercel.com](https://vercel.com)**.
2. Pulsa **"Sign Up"** y elige **"Continue with GitHub"** (así usa la misma cuenta que acabas de crear, sin tener que inventarte otra contraseña).
3. Te pedirá autorizar el acceso — pulsa **"Authorize Vercel"**.
4. En el panel de Vercel, pulsa **"Add New..."** → **"Project"**.
5. Verás una lista de tus repositorios de GitHub. Busca `panaderia-reparto` y pulsa **"Import"** a su lado.

**No pulses "Deploy" todavía** — antes hay que hacer la FASE 7.

---

## FASE 7 — Meter las claves de Supabase en Vercel

Todavía en esa misma pantalla de configuración del proyecto (antes de desplegar):

1. Busca el apartado **"Environment Variables"** (puede estar plegado, pulsa para abrirlo).
2. Añade dos variables, una por una:
   - **Name**: `NEXT_PUBLIC_SUPABASE_URL` → **Value**: la Project URL que copiaste en la FASE 4
   - **Name**: `NEXT_PUBLIC_SUPABASE_ANON_KEY` → **Value**: la clave anon public que copiaste en la FASE 4
3. Después de cada una, pulsa **"Add"**.
4. Ahora sí, pulsa el botón **"Deploy"**.
5. Espera 1-2 minutos. Verás una animación de construcción y, al terminar, confeti en la pantalla y un botón para visitar tu web.

Esa dirección web (algo como `panaderia-reparto.vercel.app`) es la app, ya en internet, de verdad.

---

## FASE 8 — Probarlo y ponerlo en el iPhone

1. Abre esa dirección en el navegador del **iPhone** (Safari).
2. Verás la pantalla de inicio con el logo de Boutique del Pan y dos botones: "Acceso Admin" y "Acceso Repartidor".
3. Para instalarlo como una app: pulsa el icono de **compartir** (el cuadrado con la flecha hacia arriba, abajo en Safari) → desliza y busca **"Añadir a pantalla de inicio"** → **"Añadir"**.
4. Aparecerá un icono con el logo de la panadería en la pantalla de inicio del iPhone, como cualquier otra app.

---

## Qué es normal y qué no

Es totalmente normal que ahora mismo, dentro de la app, los clientes y productos que veas sean los de ejemplo ("Bar Los Álamos", etc.) — eso es justo lo próximo que vamos a conectar aquí, para que reflejen los datos reales de la panadería. Lo importante de hoy es que ya tienes la app viva, con dirección propia, funcionando en el iPhone.

Si algo no coincide exactamente con lo que ves en pantalla en cualquier fase (los sitios web cambian de vez en cuando el sitio de algún botón), dime en qué fase y paso estás y qué ves, y te digo exactamente dónde pulsar.
