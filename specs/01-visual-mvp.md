# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Implementado
> **Depende de:** Ninguno
> **Fecha:** 2026-12-24
> **Objetivo:** Portar a Next.js las cinco pantallas del prototipo de `references/templates/`, con datos mock y sin juegos reales.

## Alcance

**Dentro:**

- Cinco pantallas, fieles al prototipo:

| Pantalla | Ruta | Origen |
| --- | --- | --- |
| Biblioteca | `/` | `biblioteca.jsx` |
| Detalle | `/juego/[id]` | `detalle.jsx` |
| Reproductor | `/juego/[id]/jugar` | `reproductor.jsx` |
| Acceso | `/acceso` | `auth.jsx` |
| Salón de la Fama | `/salon` | `salon.jsx` |

- Navegación superior, menú móvil y pie, comunes a todas las rutas.
- Búsqueda por nombre y filtro por categoría en la biblioteca.
- Partida simulada: la puntuación sube sola, con pausa, fin, reinicio y modal de guardado.
- Sesión simulada: cualquier usuario entra, sin validar la contraseña.
- Sesión y puntuaciones guardadas en `localStorage`.
- Página 404 temática para rutas e ids inexistentes.

**Fuera de alcance (futuros specs):**

- Lógica de cualquier juego real.
- Backend, base de datos y autenticación real.
- Acceso con Google y GitHub: los botones se muestran, pero no hacen nada.
- Mostrar en el salón o en el detalle las puntuaciones guardadas en `av_scores`.
- Sistema de créditos: `CRÉDITOS · 03` es texto fijo.
- Framework de tests.

## Modelo de datos

Datos mock en `app/data/`, carpeta nueva:

```ts
// app/data/games.ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string;      // "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string;   // CSS class, e.g. "cover-bricks"
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;
  plays: string;   // "12.4K"
};

// exports: GAMES (8 games), CATEGORIES ("TODOS" + categories), getGame(id)

// app/data/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string };

// exports: seededScores(seed, count): ScoreRow[]
```

Datos en `localStorage`:

```ts
// key "av_user"
type User = { name: string }; // uppercase, max 10 characters

// key "av_scores"
type SavedScore = { game: string; score: number; name: string; at: number }; // stored as an array
```

Convenciones:

- `GAMES`, `PLAYERS` y `seededScores` se copian de `data.jsx` sin cambiar valores ni algoritmo.
- Las semillas son las del prototipo: `id.length * 17 + 3` (10 filas) en el detalle e `id.length * 23 + 7` (12 filas) en el salón.
- Los números se muestran con `toLocaleString("es-ES")`.
- Sin sesión, la clave `av_user` no existe.
- La contraseña y el correo no se guardan nunca.

## Plan de implementación

Reglas para todos los pasos:

- Leer antes la guía correspondiente en `node_modules/next/dist/docs/app/`.
- Usar la skill `/frontend-design` al crear UI.
- Reutilizar las clases de `app/globals.css`.
- Usar `"use client"` solo en componentes con estado o eventos.

1. **Datos.** Crear `app/data/games.ts` y `app/data/scores.ts`. Prueba: `npx tsc --noEmit` pasa.
2. **Almacenamiento.** Crear `app/data/storage.ts` con lectura y escritura de `av_user` y `av_scores`. Incluir un hook `useUser` seguro ante hidratación. Todo acceso a `localStorage` captura errores.
3. **Marco común.** Crear `app/components/Nav.tsx` y `app/components/Footer.tsx`, y montarlos en `app/layout.tsx` alrededor de `<main className="av-main">`. Prueba: la navegación y el menú móvil se ven en `/`.
4. **Biblioteca.** Crear `app/components/GameCard.tsx` y `app/components/Library.tsx`. Sustituir la plantilla de `app/page.tsx`. Prueba: buscar y filtrar en `/`.
5. **404.** Crear `app/not-found.tsx` con estilo arcade y un botón a `/`. Prueba: abrir `/no-existe`.
6. **Detalle.** Crear `app/juego/[id]/page.tsx` con `generateStaticParams` a partir de `GAMES`. Llamar a `notFound()` si el id no existe. Prueba: abrir `/juego/caida` y `/juego/xyz`.
7. **Reproductor: partida.** Crear `app/components/GamePlayer.tsx` y `app/juego/[id]/jugar/page.tsx`, con HUD, pantalla CRT, contador y pausa. Usar también `generateStaticParams` y `notFound()`.
8. **Reproductor: fin.** Crear `app/components/GameOverModal.tsx` con guardado en `av_scores`, reinicio y vuelta a la biblioteca.
9. **Acceso.** Crear `app/components/AuthForm.tsx` y `app/acceso/page.tsx`. Prueba: entrar y ver el nombre en la navegación.
10. **Salón.** Crear `app/components/HallOfFame.tsx` y `app/salon/page.tsx`, con pestañas, podio, tabla y fila del usuario.

## Criterios de aceptación

**General**

- [x] `npm run build` termina sin errores.
- [x] `npx tsc --noEmit` termina sin errores.
- [x] `npx eslint --ignore-pattern 'references/**'` termina sin errores.
- [x] Ninguna de las cinco rutas muestra errores en la consola, incluidos los de hidratación, con y sin sesión.
- [x] A 1280 px y a 375 px, cada pantalla tiene los mismos textos, bloques y orden que el prototipo.
- [x] A 375 px, el botón `≡` abre el menú, y pulsar un enlace o el fondo lo cierra.
- [x] "Biblioteca" aparece activa en `/`, `/juego/[id]` y `/juego/[id]/jugar`.

**Biblioteca**

- [x] `/` muestra 8 juegos.
- [x] Buscar `ca` muestra CAÍDA y ROCAS, y ningún otro juego.
- [x] El filtro `SHOOTER` muestra solo INVASORES y ROCAS.
- [x] Una búsqueda sin coincidencias muestra `NO HAY RESULTADOS`.
- [x] Pulsar una tarjeta abre `/juego/[id]`.

**Detalle y 404**

- [x] `/juego/caida` muestra la ficha y 10 puntuaciones ordenadas de mayor a menor.
- [x] `JUGAR AHORA` abre `/juego/caida/jugar`.
- [x] `/juego/xyz`, `/juego/xyz/jugar` y `/no-existe` muestran la 404 temática.

**Reproductor**

- [x] La puntuación sube sola, `PAUSA` la detiene y `REANUDAR` la continúa.
- [x] El nivel mostrado es siempre `floor(score / 2500) + 1`.
- [x] `FIN` detiene la puntuación y abre el modal con la puntuación final.
- [x] `GUARDAR PUNTUACIÓN` añade una entrada a `av_scores` y muestra `PUNTUACIÓN GUARDADA`.
- [x] `JUGAR DE NUEVO` cierra el modal y empieza con puntuación 0 y nivel 01.
- [x] Sin sesión, el jugador es `INVITADO`; con sesión, es el nombre del usuario.

**Acceso y salón**

- [x] Entrar con `px_kai` lleva a `/` y muestra `PX_KAI` en la navegación.
- [x] Al recargar, la sesión se conserva.
- [x] Pulsar el nombre en la navegación cierra la sesión y borra `av_user`.
- [x] `JUGAR COMO INVITADO` lleva a `/` sin sesión.
- [x] La pestaña `CREAR CUENTA` añade el campo de correo.
- [x] Cada pestaña de `/salon` muestra su podio y 12 filas.
- [x] La fila `TU MEJOR MARCA` aparece solo con sesión.

## Decisiones

- **Sí:** un solo spec. Es un MVP visual y cada pantalla ocupa uno o dos pasos.
- **Sí:** rutas reales en español. Son compartibles y coherentes con la UI.
- **No:** router por hash del prototipo. Impide usar enlaces y prerenderizado de Next.js.
- **Sí:** reutilizar las clases de `app/globals.css`. El tema ya está portado y da la máxima fidelidad.
- **No:** reescribir los estilos con utilidades de Tailwind. Más trabajo y riesgo de diferencias visuales.
- **Sí:** datos en `app/data/` y componentes en `app/components/`. Sin `page.tsx` no generan rutas.
- **Sí:** `localStorage` con las claves del prototipo. No hay backend en este MVP.
- **Sí:** corregir los bugs del prototipo. El nivel subía de forma errática y ahora depende solo de la puntuación.
- **Sí:** vidas fijas en 3. Sin juego real, nada puede restarlas.
- **Sí:** `TU MEJOR MARCA` usa los valores simulados del prototipo. Conectarla con `av_scores` irá en otro spec.
- **Sí:** 404 temática. Redirigir a `/` ocultaría el error al usuario.
- **Sí:** `generateStaticParams` en las rutas de juego. El catálogo es fijo y, con `cacheComponents`, evita tratar `params` como dato de petición.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `localStorage` no existe en el servidor y causa errores de hidratación | Renderizar primero como invitado y leer la sesión en el cliente con `useUser`. |
| `localStorage` bloqueado o con JSON corrupto | Capturar el error y tratarlo como sin sesión o lista vacía. |
| Un usuario escribe una contraseña real en el acceso simulado | No guardarla ni enviarla. |
| `cacheComponents` rechaza en el build valores no deterministas | Usar `Math.random()` y `Date.now()` solo en efectos y eventos del cliente. |

## Lo que **no** incluye este spec

- Juegos reales.
- Backend, cuentas reales o acceso social.
- Puntuaciones guardadas visibles en las clasificaciones.
- Créditos funcionales.
- Aviso cuando no se puede guardar la sesión: `signIn` (`app/data/storage.ts`) ignora el fallo de `localStorage` y el usuario entra como invitado sin saberlo. `saveScore` sí lo informa.

Cada una de esas cosas, si llega, irá en su propio spec.
