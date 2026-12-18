# Tarjetón semanal — instrucciones para la sesión automática (martes)

Objetivo: generar el vídeo "Top 7 de 4 ligas" del último finde (viernes a lunes) y entregarlo.

## Pasos

1. `cd tiktok/tarjeton && NODE_USE_ENV_PROXY=1 node fetch-data.js`
   - `NODE_USE_ENV_PROXY=1` hace que el `fetch` de Node pase por el proxy de la sesión (que pone la clave).
   - Descarga clasificaciones y resultados de api.football-data.org y escribe `jornada.json`.
   - Si falla por red o por 401/403, **para y avisa**: no inventes resultados ni los rellenes de memoria.
2. Contrasta con una búsqueda web **al menos** los partidos que vayas a usar para el gancho, el MVP y el payaso.
   Si la API y la web no coinciden, manda la web oficial de la liga; si sigue sin estar claro, no uses ese partido como chiste.
3. Rellena en `jornada.json` todo lo que está en `"TODO"`:
   - `leagues[].rows[][4]`: una chicana por partido, de 2 a 5 palabras, en MAYÚSCULAS.
   - `rows[][5] = true` en los 1-3 tropiezos más gordos de equipos del top 7 (fila en rojo).
   - `hook.lines`: 3 líneas cortas (≤ 14 caracteres cada una); `hook.victims`: 3 claves de `teams` de equipos que tropezaron.
   - `mvp` y `clown`: `team` (clave de `teams`) y `why` (una frase, ≤ 60 caracteres, con el dato concreto).
   - `cta.opts`: 3 claves de `teams` (los candidatos a "¿Quién estuvo peor?").
   - `_meta.sugerencias` lista quién del top 7 perdió o goleó: úsalo como punto de partida.
4. `node render.js` → `tarjeton.mp4`. Revisa antes `node render.js --frames 2,8,14,20,26` y mira los PNG:
   nada cortado, nombres legibles, chicanas sin tapar escudos.
5. Entrega: manda el MP4 al usuario con SendUserFile (status `proactive`) y un resumen de 3 líneas
   (partidos por liga, MVP, payaso). Haz commit de `jornada.json` en la rama de trabajo.

## Tono de las chicanas

- Picante de grada, contra **equipos y resultados**, nunca contra personas concretas por su origen,
  aspecto, vida privada o tragedias. Nada de insultos racistas, homófobos ni sobre lesiones o muertes.
- Siempre con dato real: "1–2 EN CASA CON EL MONZA" pega más que "SON MALÍSIMOS".
- Ejemplos que funcionaron: MANITA · CHOLO, ¿Y ESO? · PASEO EN LA ROSALEDA · ADIÓS AL INVICTO ·
  VERGÜENZA EN TURÍN · EL DERBI ES CELESTE · BOSTEZO.

## Requisitos de la sesión

- Secreto de red para `api.football-data.org` (cabecera `X-Auth-Token`), con el host permitido.
- Chromium + Playwright + ffmpeg (ya vienen en la imagen de la nube).
