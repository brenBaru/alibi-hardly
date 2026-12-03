# Tanda 6 · App instalable y publicación

## Qué hay de nuevo
- **App instalable (PWA):** en Android/Chrome aparece el botón «Instalar la app en el celular» en la pantalla de inicio; en iPhone, el aviso de cómo agregarla. Queda con su ícono y se abre a pantalla completa.
- **Funciona sin conexión para abrirla:** la pantalla de inicio, los estilos y los casos ya vistos se guardan en el celular. (Jugar entre celulares sigue necesitando internet.)
- **Ícono propio** (carpeta con «A?» y sello rojo) en varios tamaños, incluido el de Android «maskable» y el de iPhone.
- **Listo para publicar** en Vercel o Cloudflare Pages (`vercel.json` y `public/_headers`).
- **Publicada en https** el dossier de cada jugador viaja siempre cifrado (Tanda 3).

## Paso 1 · Aplicar los archivos
1. Descomprimí `alibi-hardly-tanda6.zip` sobre tu repo. Agrega/reemplaza: `src`, `index.html`, `vercel.json`, `public/manifest.webmanifest`, `public/sw.js`, `public/favicon.svg`, `public/_headers`, `public/icons/`, `docs`.
2. Si en `public/` tenías un `vite.svg` de la plantilla, podés borrarlo.

## Paso 2 · Comprobar que arma bien (en tu compu)
1. `npm run build` → tiene que terminar sin errores en rojo. Si aparece alguno, copiame el mensaje completo y lo corrijo.
2. `npm run preview` → abrí la dirección que muestra (ej. http://localhost:4173). Es la versión «de producción», con el service worker activo.

## Paso 3 · Subir a git
```
git add .
git commit -m "Tanda 6: app instalable y publicación"
git push
```
(una línea por vez)

## Paso 4 · Publicar en Vercel (gratis)
1. Entrá a https://vercel.com → **Sign Up** → **Continue with GitHub**.
2. **Add New… → Project** → elegí el repositorio `alibi-hardly` → **Import**.
3. Vercel detecta solo que es Vite. No cambies nada de Build ni Output.
4. Abrí **Environment Variables** y agregá estas dos (los nombres tienen que ser **exactos**):
   - `VITE_SUPABASE_URL` → la URL de tu proyecto de Supabase
   - `VITE_SUPABASE_ANON_KEY` → la clave «anon public»
5. **Deploy**. En 1 o 2 minutos te da una dirección tipo `https://alibi-hardly-xxxx.vercel.app`.
6. A partir de ahí, cada `git push` publica la versión nueva sola.

> Si te olvidaste las variables: agregalas en **Settings → Environment Variables** y después **Deployments → ⋯ → Redeploy**. Las variables se leen al construir la app, no después.

*Alternativa:* Cloudflare Pages (https://pages.cloudflare.com) → Connect to Git → framework **Vite**, build `npm run build`, carpeta `dist`, y las mismas dos variables.

## Paso 5 · Probar de verdad entre celulares
1. Abrí tu dirección de Vercel en el celular del anfitrión → **Crear partida**.
2. Los demás escanean el QR (o abren el link `?sala=`) desde sus propios celulares, con datos móviles o cualquier wifi.
3. Si en la pantalla de inicio aparece el aviso «Modo local: solo funciona entre pestañas…», faltan o están mal las variables de Supabase (volvé al Paso 4).
4. Para instalarla: Android → botón **Instalar la app en el celular** (o menú ⋮ → *Instalar app*). iPhone → Safari → **Compartir → Agregar a pantalla de inicio**.

## Cómo se actualiza una versión instalada
Después de un `git push`, los celulares reciben la versión nueva la **próxima vez que abren la app con internet** (a veces hace falta abrirla dos veces). Para forzar que todos bajen todo de cero, cambiá `VERSION = 'v1'` por `'v2'` en `public/sw.js`.

## Cosas para tener en cuenta
- Supabase en plan gratis puede **pausar el proyecto si pasa mucho tiempo sin uso**; si un día no conecta, entrá a supabase.com y tocá *Restore/Resume*. Revisá sus límites actuales de conexiones simultáneas si vas a jugar con grupos muy grandes.
- Las dos claves de Supabase van **solo** en las variables de Vercel y en tu `.env.local`; nunca en el código ni en chats.
- Los casos incluidos (`/cases/caso-001.json`) son archivos públicos del sitio (ver límites de la Tanda 3).

## Pruebas que se corrieron
Chromium real (con servidor de producción simulado): manifest válido; íconos 192, 512, maskable y Apple con sus tamaños; el service worker se registra, se activa y toma el control; **sin conexión** la app abre y muestra los casos ya vistos; sin errores de consola. No se pudo probar la instalación real en un celular ni el despliegue en Vercel (el entorno de pruebas no tiene internet).
