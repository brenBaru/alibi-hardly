# Alibi? Hardly

*Department of Suspiciously Convenient Excuses*
"Todos tienen una coartada. Ninguna resiste dos preguntas."

Juego web de Murder Mystery para cumpleaños y reuniones. Sin registro: se entra con código de sala o QR.

## Cómo correrlo
```
npm install
npm run dev -- --host
```
Abrí `http://localhost:5173`. Para probar en el celular, usá la dirección **Network** que muestra la terminal, con la misma wifi.

## Cómo comprobar que todo está bien
```
npm run build
npm run case:build
npm run case:schema
```

## Estado
MVP jugable desde un solo dispositivo (modo prueba). Falta la sincronización entre celulares. Ver `docs/ARQUITECTURA.md`.

## Agregar un caso nuevo
1. Escribir `cases-src/caso-XXX.parte1.json` y `caso-XXX.parte2.json` respetando `public/cases/case.schema.json`.
2. Adaptar `scripts/buildCase.mjs` a los nuevos nombres y ejecutarlo hasta que no tenga errores.
3. Sumar una entrada en `public/cases/index.json`.

## Trabajo con el chat de Copilot
1. `npm run contexto` genera la carpeta `contexto/` con todo el código en archivos de texto.
2. Adjuntar esos archivos al chat y pegar los prompts de `docs/COPILOT_PROMPT.md`.
3. Copiar al proyecto los archivos que entregue el chat, probar y repetir.
