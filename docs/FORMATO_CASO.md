# Formato de un caso (resumen para quien escribe o genera casos)

Un caso es **un archivo `.json`**. Para ver uno completo y válido: `ejemplos/caso-ejemplo-4.json` (mínimo) o `public/cases/caso-001.json` (el de Polo).
Para revisar un caso: `npm run caso:validar -- ruta/al/caso.json` (o cargarlo desde la app: **Crear partida → Cargar un caso propio**).

## Secciones
| Sección | Qué es |
|---|---|
| `id`, `schemaVersion` | `id` único en minúsculas y guion bajo (ej. `caso_navidad`). `schemaVersion`: `"1.0.0"` |
| `meta` | título, tagline, ambientación, intro (lectura de apertura), idioma, `players {min,max}`, duración, dificultad (`easy`/`medium`/`hard`), `timeframe` con `start`, `end` y `crimeWindow {from,to}` |
| `locations` | lugares (`id`, `name`, `icon`) |
| `characters` | personajes con su `dossier`: `secretIdentity`, `schedule` (cronograma), `observations` («lo que vi»), `objectives` (2 recomendados) |
| `clues` | pistas (`type`: physical/testimony/document/digital/forensic, `isRedHerring`, `refutesStatementIds`, `unlock.round` 1-3, `unlock.privateTo` para pistas privadas) |
| `documents` | chats, notas, tickets, mails… para el Modo B |
| `rounds` | exactamente 3: `alibis`, `new_evidence`, `final_accusation` |
| `board.stages` | etapas del Modo B: qué pistas y documentos se destapan en cada una |
| `solution` | culpable, método, móvil, prueba clave, opciones del veredicto, paso a paso, mentiras, pistas engañosas, puntajes |

## Cantidad de jugadores
- `meta.players.max` puede llegar hasta **30**.
- **Modo A (roleplay):** cada jugador necesita su propio personaje, así que el tope real es `min(max, cantidad de personajes)`. Para 12 jugadores hacen falta **12 personajes**.
- **Modo B (todos detectives):** no usa personajes por jugador, así que el tope es `max` aunque haya menos personajes.
- Con más de ~16 jugadores todo funciona, pero las listas y el ranking quedan largos.

## Reglas que el validador comprueba (las mismas que se cumplen en el caso de Polo)
1. Ids únicos en todo el caso; las referencias (lugares, personajes, pistas, declaraciones) tienen que existir.
2. Cada cronograma cubre `timeframe.start`→`end` **sin huecos ni solapamientos**.
3. Una declaración falsa (`isTrue: false`) necesita `trueActivity` y un `trueLocationId` distinto del declarado.
4. Cada «lo que vi» coincide con el **cronograma real** de la persona observada.
5. Cada testigo estuvo **realmente** en ese lugar y horario.
6. Toda mentira figura en `solution.lies` y la refuta **al menos una pista real** (no red herring).
7. La respuesta correcta (método, móvil, prueba clave) está dentro de `verdictOptions`; la prueba clave no es una pista engañosa.
8. Toda pista engañosa tiene su nota en `redHerringNotes` (y solo ellas).
9. Cada pista figura en la ronda que declara (`globalClueIds` o `privateClueGrants`) y `privateTo` coincide con `privateClueGrants`.
10. `final_verdict` solo se permite en la ronda 3.

Avisos (no bloquean): el culpable sin mentiras o con coartada válida, pistas que no aparecen en el tablero del Modo B, más de 2 objetivos, `max` mayor que los personajes.
