# Alibi? Hardly · Arquitectura

Department of Suspiciously Convenient Excuses
"Todos tienen una coartada. Ninguna resiste dos preguntas."

## 1. Stack

| Capa | Elección |
|---|---|
| Framework | Vite + React + TypeScript |
| Estilos | Tailwind CSS v4 + tokens "Dossier" |
| Estado | Zustand (+ persist en localStorage) |
| Validación | Zod + Ajv (JSON Schema) |
| Animaciones | Framer Motion (Entrega 5) |
| QR | qrcode.react |
| Tiempo real | Supabase Realtime o PartyKit (Entrega 5) |
| Deploy | Vercel o Cloudflare Pages |
| PWA | vite-plugin-pwa (Entrega 5) |

## Decisiones clave

1. Los casos son JSON estático en /public/cases/*.json. Agregar un caso es sumar un archivo.
2. Capa de transporte abstracta (GameTransport). El MVP usa LocalTransport; luego se agrega SupabaseTransport sin tocar la UI.
3. Anti-spoiler: solution no entra al estado de los jugadores hasta la fase reveal. La seguridad real la implementa el servidor de sala.
4. Marca centralizada en src/core/brand.ts y textos en src/i18n/es.ts. Ningún componente escribe textos a mano.
5. Máquina de estados:
   - Modo A: lobby, r1_alibis, r2_evidence, r3_accusation, verdict, reveal
   - Modo B: lobby, investigation (etapa 1..N), verdict, reveal

## Estructura de código

src/core (brand, types, caseSchema, validateCase, scoring)
src/i18n (es)
src/state (gameStore, notebookStore, transport/)
src/screens (Home, CrearSala, Lobby, Dossier, Ronda, Tablero, Veredicto, Revelacion)
src/components (Cronograma, FichaSospechoso, SelloMiente, EtiquetaEvidencia, Libreta, Pistas)
public/cases (caso-001.json, case.schema.json)

## 2. Pantallas

Inicio > Crear partida > Sala > [Modo A] Dossier + Ronda | [Modo B] Expediente > Veredicto > Revelación > Inicio
Inicio también permite Unirme (código o QR) > Sala.

S1 Inicio: marca, subtítulo, tagline, botones Crear partida / Unirme con código, campo de código y QR.
S2 Crear partida: elegir caso, modalidad (A Roleplay y Secretos / B Todos Detectives con Individual o Equipos), botón Generar sala.
S3 Sala de espera: código de sala, QR, lista de jugadores, personaje Aleatorio/Elegir, botón Empezar (solo anfitrión).
S4 Dossier (Modo A): pestañas Yo, Cronograma, Lo que vi, Objetivos. Barra inferior: Pistas, Libreta, Acusar.
S5 Barra de ronda (Modo A): ronda N/3, temporizador, nueva pista global, consigna, botón Avanzar (solo anfitrión).
S6 Expediente (Modo B): pestañas Sospechosos, Línea de tiempo, Documentos. Sello MIENTE. Botones Libreta y Veredicto.
S7 Libreta: por sospechoso Inocente / Sospechoso / Miente, más notas rápidas.
S8 Veredicto: Culpable + Método/Arma + Móvil + Prueba clave, botón Sellar veredicto.
S9 Revelación: culpable, paso a paso, mentiras refutadas con su pista, ranking de aciertos, Jugar otro caso.

Tokens: fondo #0E0F13, papel #1A1C22, sello #C8372D, evidencia #E3B341.
Títulos en Playfair Display; horarios y códigos en JetBrains Mono.

## 5. Invariantes de guion (los verifica validateCase.ts)

1. Todos los *Id apuntan a entidades existentes.
2. El schedule de cada personaje cubre todo el timeframe sin huecos ni solapamientos, con from < to.
3. Cada statement con isTrue=false figura en solution.lies y tiene al menos una pista no red herring en refutedByClueIds.
4. Nadie está en dos lugares a la vez según su versión verdadera; los witnessIds coinciden con el cronograma real de los testigos.
5. El culpable no tiene coartada verificable dentro de crimeWindow; los inocentes tienen todo explicado.
6. Cada observation coincide con el cronograma real del observado.
7. Hay un único culpable, método, móvil y prueba clave posibles, y están dentro de verdictOptions.
8. Toda pista isRedHerring=true aparece en redHerringNotes.
9. La cantidad de personajes está entre players.min y players.max, con 2 objetivos cada uno.
10. Toda pista tiene unlock.round (Modo A) y toda pista y documento aparece en alguna etapa de board.stages (Modo B).
11. Todos los textos visibles del caso están en castellano (meta.language = es o es-AR).