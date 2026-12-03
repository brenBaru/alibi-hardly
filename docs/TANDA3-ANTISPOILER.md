# Tanda 3 · Anti-spoiler real

## Qué cambió
Antes, cada celular descargaba el archivo del caso completo (con la solución). Ahora **los invitados nunca reciben la solución mientras se juega**:

| Qué | Quién lo recibe | Cuándo |
|---|---|---|
| **Esqueleto público** (lugares, personajes sin secretos, rondas sin el guion del anfitrión, opciones del veredicto) | todos | al entrar |
| **Pistas y documentos ya destapados** (sin marcas de «engañosa» ni a quién refutan) | todos | a medida que se destapan |
| **Tu dossier completo** (secreto, cronograma con la verdad, «lo que vi», objetivos) y tus pistas privadas | **solo vos**, cifrado para tu celular | al empezar la partida |
| **Caso completo** (culpable, método, móvil, mentiras, pasos) | todos | recién en la revelación |

- Los invitados ya **no descargan** `cases/caso-001.json`: el anfitrión les manda la versión sin secretos por la sala.
- Una pista privada solo la ve su dueño; si la comparte, pasa a verla toda la sala.
- Cifrado del dossier: cada invitado genera un par de claves en su celular y manda la pública al entrar; el anfitrión cifra con ella (RSA-OAEP + AES-GCM). Aunque alguien mire todo lo que viaja por la sala con las herramientas del navegador, no puede abrir el dossier de otro.
- Si un invitado recarga la página, conserva su dossier (queda guardado en su celular). Si lo pierde, lo vuelve a pedir solo.

## Pasos para aplicar
1. Descomprimí `alibi-hardly-tanda3.zip` sobre tu repo (reemplaza `src`).
2. No hay que instalar nada nuevo. Probá como en la Tanda 2 (3 pestañas, o celulares con Supabase).
3. Para comprobarlo vos: en una pestaña de **invitado** abrí las herramientas del navegador (F12) → pestaña *Network/Red*. No tiene que aparecer ninguna descarga de `caso-001.json`.

## Límites que conviene conocer
- **El anfitrión ve todo.** Su celular tiene el caso completo (tiene que repartir personajes y revelar). Si el anfitrión también juega, conviene que no mire las herramientas del navegador. Si querés jugar «a ciegas», usá otro celular de anfitrión que no participe.
- **Cifrado solo en páginas seguras.** El navegador solo permite cifrar en `https://` o `localhost`. Probando por wifi con `http://192.168…` el dossier viaja **sin cifrar** (igual no se descarga ningún archivo con la solución). Con el sitio publicado en https (Tanda 6) siempre se cifra.
- **Los casos incluidos siguen siendo archivos públicos** en el sitio (`/cases/caso-001.json`): quien conozca esa dirección podría descargarlo. Esconderlo de verdad exige un servidor propio; para juntadas entre amigos alcanza, pero no es a prueba de un curioso que adivine la dirección.
- Tu propio dossier incluye tus pistas privadas de **todas** las rondas desde el principio (solo las tuyas); el juego te las muestra recién cuando corresponde.

## Pruebas que se corrieron
- Un «espía» que anota **todo** lo que viaja por la sala: durante las rondas y el veredicto no aparece ninguna pista engañosa, mentira, explicación, secreto ni objetivo ajeno.
- El estado de cada invitado solo contiene su propio dossier; la solución viene vacía hasta la revelación.
- Pista privada: solo la ve su dueño; al compartirla la ven todos.
- Revelación: todos reciben el caso completo y el ranking se calcula.
- Recarga de un invitado a mitad de partida; navegador real (Chromium) con 3 pestañas: el invitado no descarga el caso y solo guarda su dossier.
