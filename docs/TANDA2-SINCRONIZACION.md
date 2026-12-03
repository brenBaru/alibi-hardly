# Tanda 2 · Sincronización entre celulares

## Qué cambió
- Cada invitado entra desde **su propio celular** con el código de 4 letras o el QR/link (`?sala=CODIGO`) y escribe su nombre.
- El celular del **anfitrión es la autoridad**: arma la sala, reparte personajes, avanza rondas y publica el estado. Los invitados piden cosas (entrar, compartir una pista, sellar veredicto) y el anfitrión decide.
- Cada uno ve **solo su dossier**; la libreta y las notas quedan en su propio celular.
- Se ve quién está conectado (puntito verde, «3 conectados»). Si se cae el anfitrión, los invitados ven un aviso y todo se retoma solo cuando vuelve.
- Si alguien **recarga la página** o se le apaga el celular, vuelve a la partida solo.
- El temporizador se corrige con el reloj del anfitrión (no importa si los celulares tienen hora distinta).
- El selector «Jugando como» y los botones de prueba ahora **solo aparecen con `?debug=1`** en la dirección.

## Probarlo SIN Supabase (en tu compu, 3 pestañas)
Sin claves, la app usa un modo local que conecta **pestañas del mismo navegador**.
1. `npm run dev` y abrí la dirección que muestra (ej. http://localhost:5173).
2. Pestaña 1: **Crear partida** → tu nombre → **Generar sala**. Anotá el código.
3. Pestañas 2 y 3 (nuevas, mismo navegador): abrí `http://localhost:5173/?sala=CODIGO`, escribí un nombre y tocá **Unirme con código**.
4. En la pestaña 1 tocá **Empezar partida**: las otras pestañas pasan solas al dossier.

## Jugar entre celulares de verdad (Supabase, gratis)
Supabase es un servicio que hace de «cartero» entre los celulares. No guarda datos de la partida.
1. En la terminal, dentro de la carpeta del proyecto: `npm install @supabase/supabase-js` (**este paso es obligatorio aunque no uses Supabase todavía**, porque el código lo importa).
2. Entrá a https://supabase.com → crear cuenta → **New project** (nombre libre, elegí una región cercana y una contraseña cualquiera; guardala).
3. Cuando termine de crearse: **Project Settings → API**. Copiá **Project URL** y la clave **anon public**.
4. En VS Code, copiá `.env.example` como `.env.local` y pegá los dos valores. (`.env.local` ya queda fuera de git.)
5. Frená el servidor (Ctrl+C) y volvé a correr `npm run dev -- --host`. La opción `--host` muestra una dirección tipo `http://192.168.x.x:5173` que podés abrir desde celulares conectados al **mismo wifi**.
6. Para jugar fuera de tu wifi hace falta publicar la app (Tanda 6).

> La clave «anon public» está pensada para ir en el navegador. Aun así, no la pegues en chats públicos. No uses nunca la clave «service_role».

## Límites conocidos (se resuelven en tandas siguientes)
- **Anti-spoiler (Tanda 3):** el archivo del caso, con la solución, se descarga en cada celular. Un curioso que sepa mirar las herramientas del navegador podría verla.
- **Equipos (Modo B):** cada celular tiene su propia libreta; cuando un equipo sella el veredicto cuentan los sellos «Miente» del celular que selló.
- Si el anfitrión fuerza la revelación antes de que alguien selle, esa persona figura «sin veredicto».
- El anfitrión no puede traspasar la sala a otro celular (Tanda 5).

## Pruebas automáticas que se corrieron
- 27 comprobaciones de sincronización con anfitrión + 3 invitados simulados (modo A, modo B individual y por equipos): entrar, sala llena, partida ya empezada, permisos, pistas privadas, veredictos, revelación, recarga de invitado y de anfitrión, cierre de sala, mensajes viejos.
- Transporte local (real) y Supabase (con cliente simulado).
- Navegador real (Chromium): anfitrión y dos invitados en pestañas distintas, entrada por `?sala=`, presencia, inicio, recarga y avance de ronda, sin errores de consola.
- **No se pudo probar contra Supabase real** (el entorno de pruebas no tiene internet): esa parte la validás vos con los pasos de arriba.
