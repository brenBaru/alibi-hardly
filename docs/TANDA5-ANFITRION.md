# Tanda 5 · Herramientas del anfitrión

Solo el anfitrión ve el botón **🎛️ Anfitrión** (arriba, en la barra). Abre el panel con:

## Reloj de la ronda
- **Pausar / Reanudar**: congela el tiempo en todos los celulares (se ve «en pausa»).
- **+1 min / +5 min**: suma tiempo, esté pausado o corriendo.
- **Saltear ronda**: el botón «Avanzar ronda» de siempre. Al avanzar, la pausa se limpia y arranca el reloj de la ronda siguiente.

## Modo proyector
Pantalla limpia para la tele (abrí la app en la compu del anfitrión y mandá la pantalla al televisor).
- En la sala de espera: QR grande, código y lista de jugadores que van entrando.
- En la partida: título de la ronda, reloj enorme, consignas y pistas ya destapadas.
- No muestra secretos ni dossiers. **Esc** o «Cerrar» para salir.

## Reasignar personaje (Modo A)
Con la partida en marcha y hasta que se abra el veredicto, elegí otro personaje para un jugador. Si otro lo tenía, **intercambian**. Cada uno recibe su dossier nuevo por el celular (cifrado) y deja de tener el anterior. Los objetivos que habían marcado se reinician.

## Recuperar la partida
Si al anfitrión se le cierra el navegador o recarga la página, vuelve solo a la sala (mismo celular/compu y mismo navegador). Los invitados siguen conectados y retoman cuando el anfitrión vuelve.
**Consejo para el cumple:** que la anfitriona use siempre el mismo dispositivo y no abra la app en modo incógnito.

## Archivos de esta tanda
`src/components/HostPanel.tsx` (nuevo), `RoundTimer.tsx`, `AppShell.tsx`, `src/screens/Ronda.tsx`, `src/state/gameStore.ts`, `src/core/types.ts`, `src/i18n/es.ts`, `harness/host.test.ts`.
