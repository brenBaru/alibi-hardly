# Contexto del proyecto · Alibi? Hardly
(Documento para adjuntar o pegar al inicio de cada chat nuevo con Copilot)

## Qué es
**Alibi? Hardly** · *Department of Suspiciously Convenient Excuses* · "Todos tienen una coartada. Ninguna resiste dos preguntas."
Juego web mobile-first de Murder Mystery para cumpleaños, sin registro (código de sala o QR). Dos modos sobre el mismo caso:
- **Modo A · Roleplay y Secretos:** dossier confidencial por jugador y 3 rondas guiadas (Coartadas, Nueva evidencia, Acusación final).
- **Modo B · Todos Detectives:** expediente digital en 3 etapas, individual o por equipos.
Ambos: libreta de deducción, sello MIENTE, veredicto estructurado (culpable + método + móvil + prueba clave) y revelación con ranking.
Idioma de la interfaz y de los casos: castellano rioplatense (voseo). Marca y subtítulo en inglés.

## Cómo trabajamos (IMPORTANTE)
- La persona que te escribe NO es programadora. No puede ejecutar ni ver tu código: solo copia lo que le das a su proyecto.
- Vos no ves el repositorio. Solo ves los archivos que te adjunto o pego. Si necesitás ver otro archivo, pedilo por su ruta antes de escribir código.
- Siempre entregá **archivos completos** (nunca fragmentos, ni «el resto queda igual», ni `...`), cada uno con su ruta exacta.
- No podés ejecutar el código: escribilo con mucho cuidado y decime cómo probarlo. Si algo falla, te voy a pegar el error exacto.

## Stack (ya instalado)
Vite + React 18 + TypeScript estricto + Tailwind CSS v4 (`@tailwindcss/vite`) + Zustand + Zod + qrcode.react. Ajv (solo desarrollo).
Por agregar según el paso: `@supabase/supabase-js`, `framer-motion`, `vite-plugin-pwa`, `vitest`.

## Comandos
`npm run dev -- --host` · `npm run build` (compila y revisa tipos) · `npm run lint` · `npm run case:build` (une y valida el caso) · `npm run case:schema`

## Reglas de código
1. TypeScript estricto, sin `any`. Con `verbatimModuleSyntax`: los tipos se importan con `import type`.
2. Ningún texto visible en los componentes: todo en `src/i18n/es.ts` (si agregás textos, devolvé el archivo completo). La marca está en `src/core/brand.ts`.
3. Tokens de estilo en `src/index.css`: `bg-fondo`, `bg-papel`, `text-evidencia`, `bg-sello`, `font-editorial`, `font-mono`.
4. Mobile-first (360 a 430 px), botones táctiles de al menos 44 px, respetar `prefers-reduced-motion`.
5. No modifiques el contenido del caso (`cases-src/`) ni `public/cases/case.schema.json`. `caso-001.json` se genera, no se edita.
6. Anti-spoiler: `solution` solo se usa en `Revelacion.tsx` y `core/scoring.ts`.
7. Toda comunicación entre dispositivos pasa por `GameTransport`; la interfaz de usuario no debe conocer Supabase.
8. Nunca pegues ni pidas claves reales en el chat: van en `.env.local` y se leen con `import.meta.env`.

## Modelo de datos clave (`src/core/types.ts`)
```ts
type Mode = 'A' | 'B'
type Mark = 'none' | 'innocent' | 'suspect' | 'liar'
type Phase = 'lobby' | 'r1_alibis' | 'r2_evidence' | 'r3_accusation' | 'investigation' | 'verdict' | 'reveal'
interface Player { id: string; nick: string; characterId?: string; teamId?: string; isHost: boolean }
interface Session { roomCode; caseId; caseFile; mode; teamsEnabled; phase; stageIndex; players: Player[]; viewerId; sharedClueIds: string[]; roundEndsAt?: number }
interface Notebook { marks: Record<string, Mark>; notes: {...}[]; liarStamps: { statementId: string; ts: number }[] }
interface Verdict { playerOrTeamId; culpritId; methodId; motiveId; keyClueId; submittedAt }
```
Transporte (`src/state/transport/GameTransport.ts`): `connect(roomCode)`, `publish(message)`, `subscribe(handler)`, `disconnect()`.

## Estado del MVP
Funciona completo (ambos modos, libreta, veredicto, revelación) desde UN solo dispositivo, con el selector «Jugando como» (modo prueba). No hay sincronización entre celulares. El anti-spoiler es solo visual: `solution` y todos los dossiers viajan en `caso-001.json`.
Detalle completo en `ARQUITECTURA.md`.
