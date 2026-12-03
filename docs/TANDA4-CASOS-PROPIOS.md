# Tanda 4 · Casos propios, validador y más jugadores

## Qué hay de nuevo
- **Cargar casos propios desde la app:** *Crear partida → Cargar un caso propio (.json)*. Se revisa antes de aceptarlo; si tiene errores te dice cuáles (en castellano) y no lo guarda. Los casos aceptados quedan guardados en ese navegador (con etiqueta «Propio» y botón *Quitar*).
- **Los invitados reciben el caso por la sala:** no hace falta que tengan el archivo; el celular del anfitrión se lo manda en trozos al entrar.
- **Más de 8 jugadores:** el tope lo define cada caso (`meta.players.max`, hasta 30). En Modo A cada jugador necesita un personaje, así que el tope es `min(max, personajes)`; en Modo B es `max`. La pantalla de crear sala avisa si un caso permite menos en Modo A.
- **Validador genérico:** `npm run caso:validar -- archivo.json`. Es el mismo que usa la app.
- **Generador de ejemplos:** `npm run caso:ejemplo -- 12 cases-src/mi-caso.json` crea un caso mínimo válido con 12 personajes para editar a mano.
- **Plantilla para pedirle casos nuevos a una IA:** `docs/PLANTILLA_GENERAR_CASO.md`.

## Pasos para aplicar (uno por vez)
1. Descomprimí `alibi-hardly-tanda4.zip` sobre tu repo (reemplaza `src`, agrega `scripts`, `docs`, `ejemplos`).
2. Abrí `package.json` y, dentro de `"scripts": { ... }`, agregá estas dos líneas (cuidá la coma de la línea anterior):
   ```
   "caso:validar": "node scripts/validarCaso.mjs",
   "caso:ejemplo": "node scripts/crearCasoEjemplo.mjs",
   ```
3. Probá el validador: `npm run caso:validar -- public/cases/caso-001.json` → tiene que decir «CASO VÁLIDO».
4. Probá la carga: `npm run dev` → *Crear partida* → *Cargar un caso propio* → elegí `ejemplos/caso-ejemplo-12.json`. Tiene que aparecer como «Propio» y decir hasta 12 en Modo A.

## Agregar un caso de forma permanente (para todos los que usen la app)
1. Copiá el JSON a `public/cases/` (ej. `public/cases/caso-002.json`).
2. En `public/cases/index.json` agregá una entrada (copiá la de `caso-001.json` y cambiá `id`, `file`, `title`, `tagline`, `players`, `durationMin`). El `id` tiene que ser el mismo que el del caso.

## Notas
- `scripts/buildCase.mjs` sigue sirviendo para ensamblar el caso de Polo (su chequeo del PIN es solo de ese caso). Para cualquier otro caso usá `caso:validar`.
- Un caso propio guardado vive en el navegador de quien lo cargó. Si cambia de celular o borra los datos del navegador, hay que volver a cargarlo.
- Hasta la Tanda 3, la solución viaja dentro del archivo del caso, también en los casos propios.
