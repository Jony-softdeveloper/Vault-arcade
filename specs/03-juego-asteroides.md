# SPEC 03 — Juego ASTEROIDES jugable

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-28
> **Objetivo:** Integrar `references/started-games/asteroids/` en Arcade Vault como juego nuevo y jugable, `ASTEROIDES`.

## Por qué existe este spec

Es el primer juego real de la app. Fija cómo un juego en `<canvas>` se comunica con React.

## Alcance

**Dentro:**

- Entrada nueva `asteroides` en el catálogo, con portada propia.
- Port de `game.js` a TypeScript en `app/games/asteroids/`.
- Misma jugabilidad que el original: nave, asteroides, niveles, 3 vidas y power-ups `TRIPLE` y `NOVA`.
- Canvas como el original, incluidos puntuación, nivel, vidas, avisos de power-ups y `GAME OVER`.
- Barra de la app completa (jugador, puntuación, vidas, nivel), sincronizada con el juego.
- Botones `PAUSA`, `FIN` y `SALIR` actuando sobre el juego real.
- Modal de fin con guardado en `av_scores`.
- Aviso en dispositivos táctiles de que el juego requiere teclado.

**Fuera de alcance (futuros specs):**

- Controles táctiles.
- Integrar `arkanoid` y `tetris`.
- Guardar puntuaciones en Supabase.
- Mostrar puntuaciones reales en el detalle o en el salón.
- Sonido, OVNIs y cambios de jugabilidad.
- Cambios en `ROCAS`, que sigue simulado.

## Modelo de datos

Sin tablas ni migraciones. `av_scores` no cambia: se guarda con `game: "asteroides"`.

Entrada nueva al final de `GAMES` (`app/data/games.ts`):

| Campo | Valor |
| --- | --- |
| `id` | `"asteroides"` |
| `title` | `"ASTEROIDES"` |
| `cat` | `"SHOOTER"` |
| `cover` | `"cover-asteroids"` |
| `color` | `"green"` |
| `best` | `32500` (mock) |
| `plays` | `"0.8K"` (mock) |
| `short` | `"Sobrevive al campo de rocas y detona la nova."` |
| `long` | `"Gira, propúlsate y dispara para partir asteroides cada vez más rápidos. Recoge el disparo triple y guarda la bomba nova para el peor momento. Flechas: girar y avanzar. Espacio: disparar. B: nova."` |
| `keyboardOnly` | `true` |

`Game` gana el campo opcional `keyboardOnly?: boolean`.

Contrato entre el juego y React (`app/games/asteroids/`):

```ts
type GameStats = { score: number; lives: number; level: number };

type GameCallbacks = {
  onStats: (stats: GameStats) => void; // only when a value changes
  onGameOver: (score: number) => void; // once per run
};

type GameHandle = {
  pause(): void;
  resume(): void;
  end(): void;     // ends the run now
  restart(): void;
  destroy(): void; // stops the loop and removes listeners
};

// createAsteroidsGame(canvas, callbacks): GameHandle
```

## Comportamiento

- El canvas mide 800 × 600 internamente y se escala al ancho de `.crt-screen`.
- Al perder la última vida, el canvas muestra `GAME OVER` y la puntuación. El modal se abre 1,5 s después.
- `Espacio` ya no reinicia. Se quita el texto `ESPACIO PARA REINICIAR`.
- `FIN` detiene la partida y abre el modal al instante con la puntuación actual.
- `PAUSA` congela el juego y muestra el aviso `EN PAUSA` existente.
- `JUGAR DE NUEVO` reinicia puntuación, vidas, nivel y power-ups.
- `preventDefault` en flechas y `Espacio` solo mientras se juega, para poder escribir en el modal.
- Al salir de la ruta se llama a `destroy()`. Al volver empieza una partida nueva.

## Plan de implementación

Reglas para todos los pasos:

- Leer antes la guía correspondiente en `node_modules/next/dist/docs/app/`.
- Usar la skill `/frontend-design` al crear UI.
- Código y comentarios en inglés. Textos de la UI en español.
- No modificar `references/`.

1. **Catálogo.** Añadir `keyboardOnly` y la entrada `asteroides` en `app/data/games.ts`. Crear `.cover-asteroids` en `app/globals.css`. El reproductor sigue simulado. Prueba: aparece en `/gallery`.
2. **Entidades.** Crear `app/games/asteroids/entities.ts` con `Bullet`, `Asteroid`, `Ship`, `Particle` y `PowerUp`, sin globales de `window` ni `document`.
3. **Motor.** Crear `app/games/asteroids/game.ts` con estado, entrada, bucle, dibujo y `createAsteroidsGame`. Prueba: `npx tsc --noEmit` pasa.
4. **Piezas comunes.** Sacar `PlayerHud` y `CrtScreen` de `GamePlayer.tsx` a archivos propios. `PlayerHud` recibe `lives`. `CrtScreen` recibe el contenido de la pantalla. Prueba: `ROCAS` funciona igual.
5. **Reproductor real.** Crear `app/components/AsteroidsPlayer.tsx`, que monta el canvas, la barra, la pausa y el modal. Usarlo en `app/juego/[id]/jugar/page.tsx` cuando `id` sea `asteroides`.
6. **Táctil.** Mostrar el aviso `REQUIERE TECLADO` con `(pointer: coarse)`. En el detalle, los juegos `keyboardOnly` muestran la etiqueta `TECLADO` en lugar de `TECLADO / TÁCTIL`.

## Criterios de aceptación

- [✅] `npm run build` termina sin errores.
- [✅] `npx tsc --noEmit` termina sin errores.
- [✅] `npx eslint --ignore-pattern 'references/**'` termina sin errores.
- [✅] `/gallery` muestra 9 juegos y el filtro `SHOOTER` incluye `ASTEROIDES`.
- [✅] `/salon` tiene la pestaña `ASTEROIDES`.
- [✅] `/juego/asteroides/jugar` muestra el juego sin errores en la consola.
- [✅] Las flechas mueven la nave, `Espacio` dispara y la página no hace scroll.
- [✅] Destruir un asteroide grande, mediano o pequeño suma 20, 50 o 100 puntos.
- [✅] Puntuación, vidas y nivel de la barra coinciden siempre con los del canvas.
- [✅] `TRIPLE` dispara 3 balas durante 7 s y `B` detona la `NOVA` recogida.
- [✅] `PAUSA` congela el juego y `REANUDAR` lo continúa desde el mismo estado.
- [✅] `FIN` abre el modal con la puntuación actual.
- [✅] Al perder las 3 vidas se ve `GAME OVER` y después se abre el modal.
- [✅] Con el modal abierto, `Espacio` escribe en el campo y no reinicia la partida.
- [✅] `GUARDAR PUNTUACIÓN` añade a `av_scores` una entrada con `game: "asteroides"`.
- [✅] `JUGAR DE NUEVO` empieza con 0 puntos, 3 vidas y nivel 01.
- [✅] Tras `SALIR` y volver, hay una sola partida nueva y la nave no va al doble de velocidad.
- [✅] A 375 px el canvas cabe sin scroll horizontal y se ve `REQUIERE TECLADO`.
- [✅] `/juego/rocas/jugar` sigue con la partida simulada.

## Decisiones

- **Sí:** entrada nueva. **No:** sustituir `ROCAS`.
- **Sí:** port a TypeScript. **No:** `iframe` en `public/`, que complica la comunicación y el estilo.
- **Sí:** canvas como el original y barra completa en la app. Se acepta ver los datos duplicados.
- **Sí:** el juego notifica los cambios a React mediante callbacks.
- **No:** reiniciar con `Espacio`. Chocaría con el modal de guardado.
- **No:** controles táctiles ahora. Los usaría el propio jugador con los dedos; irán en otro spec.
- **Sí:** nombre en español, `ASTEROIDES`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` conserva la ruta y deja bucles o listeners duplicados | Crear el juego en un efecto y llamar a `destroy()` en su limpieza. |
| `Espacio` con un botón de la barra enfocado activa el botón | Quitar el foco tras pulsar `PAUSA` o `REANUDAR`. |
| Teclas atascadas tras pausar | Vaciar el estado del teclado al pausar. |

## Lo que **no** incluye este spec

- Controles táctiles.
- Otros juegos.
- Puntuaciones en Supabase ni visibles en las clasificaciones.
- Cambios de jugabilidad.

Cada una de esas cosas, si llega, irá en su propio spec.
