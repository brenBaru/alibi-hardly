# Tanda 8 · Juego de rol (formato flexible)

La app ahora tiene **dos formatos de caso**:
- **Juego de rol** (nuevo, `"kind": "free"`): robos, asesinatos, secretos y alianzas, fiestas… Lo que se pregunta al final lo define quien arma el caso.
- **Misterio clásico** (el de siempre): coartadas con cronograma, mentiras, «sello Miente», Modo B. Sigue funcionando igual.

## Qué incluye el juego de rol
- **Ficha privada por secciones** (Quién sos, Tu historia, Lo que sabés, Tu secreto…). Las que dicen «secreto» se muestran tapadas.
- **Grupos secretos**: los aliados reciben exactamente el mismo texto y ven quiénes son. Nadie más lo ve.
- **Etapas con minutos** que el anfitrión edita (en la sala de espera y desde 🎛️ Anfitrión, también durante la partida).
- **Pistas con horario**: salen solas en el minuto indicado, para todos o solo para algunos personajes. El anfitrión también puede «Soltar ya» una pista. En pausa no sale ninguna.
- **Papeleta final propia**: preguntas de un personaje, de varios personajes o de opciones, con puntos.
- **Objetivos** que se tildan a mano o **se corrigen solos** con la papeleta (`autoCheck`).
- **Nombre real** por personaje (`realName`): quien entra con ese nombre recibe su personaje solo.
- **Imagen** por personaje (`avatar.image`, una dirección corta).
- Modo proyector, pausa y reasignación de personajes funcionan igual.

## Cómo se arma un caso
Desde la app: **📎 Plantillas para armar tu caso** → «Juego de rol»:
1. Pedirle un juego de rol a una IA.
2. Convertir mi juego de rol ya armado (fichas, secretos y pistas que ya tenías).
3. Guía del formato.
4. Ejemplo de 6 jugadores («La gala del collar»).

## Cómo se carga
**Crear partida → Cargar un caso propio** → elegir el `.json`. La app avisa los errores en pantalla. Para el juego de rol no se elige modo: es siempre de rol.

## Archivos de esta tanda
Nuevos: `src/core/freeCase.ts`, `src/core/scoringFree.ts`, `src/screens/{Partida,VeredictoRol,RevelacionRol}.tsx`, `src/components/StageMinutes.tsx`, `public/plantillas/*`, `ejemplos/caso-rol-ejemplo.json`, tests en `harness/`.
Modificados: tipos, validador, anti-spoiler, `gameStore.ts`, `App.tsx`, `Lobby`, `CrearSala`, `HostPanel`, `Plantillas`, textos.
