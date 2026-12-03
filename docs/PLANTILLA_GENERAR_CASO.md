# Plantilla para pedirle un caso nuevo a una IA

1. Abrí un chat con la IA que prefieras (Claude, ChatGPT…).
2. Adjuntá estos dos archivos: `ejemplos/caso-ejemplo-4.json` y `docs/FORMATO_CASO.md`.
3. Pegá el texto de abajo, cambiando lo que está entre `[corchetes]`.
4. Guardá la respuesta como `mi-caso.json` (solo el JSON, sin explicaciones).
5. Validalo: `npm run caso:validar -- mi-caso.json`. Si da errores, pegá la salida en el mismo chat y pedí: «corregí estos errores y devolvé el JSON completo».
6. Cargalo en la app: **Crear partida → Cargar un caso propio**.

---

Quiero que generes un caso de misterio para el juego «Alibi? Hardly», en castellano rioplatense (voseo), como **un único archivo JSON** con exactamente el formato del ejemplo adjunto `caso-ejemplo-4.json` y respetando las reglas de `FORMATO_CASO.md`.

**Tema / ambientación:** [ej. una cena de fin de año en una oficina de contadores]
**Víctima o hecho a resolver:** [ej. desapareció la caja chica / alguien envenenó el ponche]
**Cantidad de jugadores:** [ej. 12]  → tiene que haber **[12] personajes** (uno por jugador) y `meta.players` = `{ "min": [8], "max": [12] }`.
**Duración:** [60] minutos. **Dificultad:** [medium]. **Tono:** [humor ácido, apto para todo público].
**Franja horaria:** [20:00 a 23:00], ventana del crimen [21:30 a 22:00].

Condiciones obligatorias:
- Cada personaje tiene cronograma completo (sin huecos ni solapamientos), 2 objetivos secretos, al menos un «lo que vi» en los casos en que ayude, y un secreto propio (que **no** sea el crimen, salvo el culpable).
- Entre 5 y 8 mentiras en total (declaraciones con `isTrue: false`), cada una refutada por al menos una pista real.
- Mínimo 3 pistas engañosas (red herrings) con su nota en `redHerringNotes`.
- Pistas repartidas en las 3 rondas: algunas globales y varias privadas (`unlock.privateTo` + `privateClueGrants`).
- Un único culpable posible: que las pistas, sumadas, descarten a todos los demás.
- Documentos (chats, tickets, notas) para el Modo B, y 3 etapas en `board.stages` que destapen todo.
- Ids en minúsculas con guion bajo, sin repetirse en ningún lado.
- Nada de contenido ofensivo ni de personas reales.

Devolvé **solo el JSON**, sin comentarios ni texto antes o después.
