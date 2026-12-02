# Alibi? Hardly · Arquitectura

*Department of Suspiciously Convenient Excuses* · "Todos tienen una coartada. Ninguna resiste dos preguntas."

## 1. Qué es
App web mobile-first para jugar Murder Mystery en cumpleaños. El anfitrión elige una de dos modalidades sobre el mismo caso:
- **Modo A · Roleplay y Secretos:** cada invitado recibe un dossier confidencial (identidad, cronograma, lo que vio, 2 objetivos secretos). La app guía 3 rondas: Coartadas, Nueva evidencia y Acusación final.
- **Modo B · Todos Detectives:** expediente digital en 3 etapas (sospechosos, línea de tiempo cruzada, documentos, pistas), individual o por equipos.
En ambos: libreta de deducción (Inocente / Sospechoso / Miente), sello MIENTE sobre coartadas, veredicto estructurado (culpable + método + móvil + prueba clave) y revelación con ranking.

## 2. Stack
Vite + React 18 + TypeScript estricto · Tailwind CSS v4 · Zustand con persist · qrcode.react.
Se agrega en la próxima etapa: Supabase Realtime, Framer Motion, vite-plugin-pwa, Vitest.

## 3. Estructura
```
cases-src/   caso-001.parte1.json · caso-001.parte2.json     (fuente del caso)
public/cases/ case.schema.json · caso-001.json (generado) · index.json
scripts/     checkSchema.mjs · checkParte1.mjs · buildCase.mjs
src/core/    brand · types · caseTypes · caseLoader · gameLogic · scoring
src/i18n/    es.ts
src/state/   gameStore.ts · transport/{GameTransport,LocalTransport}.ts
src/screens/ Home · CrearSala · Lobby · Dossier · Ronda · Tablero · Veredicto · Revelacion
src/components/ AppShell · ui · Cronograma · FichaSospechoso · MarkChips · SelloMiente
                EtiquetaEvidencia · PistasPanel · Libreta · DocumentoView · RoundTimer
```

## 4. Flujo de contenido
`cases-src/*.json` → `node scripts/buildCase.mjs` → une, valida contra el schema y verifica las invariantes → genera `public/cases/caso-001.json`. La app carga el caso con `fetch` desde `public/cases/`. Agregar un caso = sumar sus archivos fuente y una entrada en `public/cases/index.json`.

## 5. Máquina de estados (`Session.phase`)
- Modo A: `lobby → r1_alibis → r2_evidence → r3_accusation → verdict → reveal`
- Modo B: `lobby → investigation (stageIndex 0..N-1) → verdict → reveal`
Solo el anfitrión avanza. `roundEndsAt` guarda el fin del temporizador de la ronda (Modo A).

## 6. Reglas de visibilidad de pistas (`src/core/gameLogic.ts`)
- Modo A: una pista se ve si `unlock.round <= ronda actual`. Si tiene `privateTo`, solo la ve el personaje indicado, salvo que la comparta (`sharedClueIds`).
- Modo B: se ven las pistas de las etapas hasta la actual (las `privateTo` se ignoran: todos ven todo).
- Con menos jugadores que personajes (6 a 8), los personajes sobrantes quedan sin jugador. El culpable siempre se asigna a un jugador. Las pistas clave se liberan de forma global en la Ronda 3, así el caso se resuelve aunque falte un testigo.

## 7. Dueño de la libreta y del veredicto
`ownerOf(session, player)`: en Modo B con equipos es el `teamId`; en los demás casos es el `playerId`. Libreta, sellos y veredicto se guardan por dueño.

## 8. Puntaje (`src/core/scoring.ts`)
Culpable, método, móvil y prueba clave suman según `solution.scoring`. Cada sello MIENTE sobre una mentira real suma `correctLiarStamp`; sobre una coartada verdadera resta (`wrongLiarStamp`). En Modo A se suman los objetivos secretos que el jugador marcó como cumplidos. El total nunca baja de 0.

## 9. Invariantes del guion (verificadas por `buildCase.mjs`)
1. Todos los ids apuntan a entidades existentes y no hay ids repetidos.
2. Cada cronograma cubre 20:00 a 23:00 sin huecos ni solapamientos.
3. Cada mentira figura en `solution.lies` y la refuta al menos una pista real que declara refutarla.
4. Las observaciones y los testigos coinciden con el cronograma real.
5. El culpable no tiene testigos reales dentro de la ventana del crimen; solo Roldán y Bruno tienen PIN y Bruno estaba en la cochera.
6. La solución correcta está dentro de `verdictOptions`.
7. Todo red herring está explicado en `redHerringNotes`.
8. Cada pista se libera en la ronda que declara y aparece en el tablero del Modo B.
9. El caso está en castellano (`es-AR`).

## 10. Estado actual y límites conocidos
- El MVP se juega desde UN dispositivo con el selector «Jugando como» (modo prueba). No hay sincronización entre celulares.
- Anti-spoiler solo visual: `solution` y todos los dossiers viajan en `caso-001.json`.
- Los objetivos secretos del Modo A se marcan a mano (autodeclarados).
- Aún no probado en un navegador real ni en celulares reales: pueden aparecer detalles visuales a pulir.
- `LocalTransport` (BroadcastChannel) existe pero no está conectado al store.

## 11. Pendiente (en este orden, en pasos chicos)
- **C1** Separar estado compartido de estado local del jugador, playerId persistente y modo `?debug=1` (sin red todavía).
- **C2** Conexión a Supabase Realtime (`SupabaseTransport`), sin registro de usuarios.
- **C3** Anfitrión-autoritativo: crear sala, unirse por código o QR, sala de espera sincronizada, reconexión.
- **C4** Partida sincronizada: rondas, etapas, pistas compartidas, veredictos y revelación.
- **C5** Anti-spoiler real: solución y dossiers ajenos servidos por el servidor (recomendado).
- **C6** Pulido visual y animaciones (Framer Motion).
- **C7** PWA (instalable, caché offline, Wake Lock).
- **C8** Tests (Vitest), CI y deploy (Vercel o Cloudflare Pages).
