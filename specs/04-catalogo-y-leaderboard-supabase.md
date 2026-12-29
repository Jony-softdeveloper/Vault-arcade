# SPEC 04 — Catálogo y leaderboard en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03
> **Fecha:** 2026-12-28
> **Objetivo:** Leer el catálogo de juegos y las puntuaciones desde Supabase, con respaldo local cuando no hay conexión.

## Por qué existe este spec

Es el primer uso de tablas en Supabase. Fija cómo se leen datos, qué pasa sin conexión y qué puede escribir un usuario anónimo.

## Alcance

**Dentro:**

- Tablas `games` y `scores`, vista `game_stats`, con RLS.
- Catálogo con dos orígenes en Home, biblioteca, detalle, reproductor y salón: Supabase con conexión y datos locales sin ella.
- Método único que elige el origen y, sin conexión, reúne los valores desde `GAMES` (`app/data/games.ts`).
- Leaderboard real en `/salon` y en `/juego/[id]` (12 filas).
- `best` y `plays` calculados a partir de `scores`.
- Guardado en Supabase de las puntuaciones de juegos jugables (hoy solo `asteroides`), con nombre libre.
- Cola local de puntuaciones pendientes y reintento.
- Aviso `Sin conexión`.

**Fuera de alcance (futuros specs):**

- Auth real (la sesión sigue simulada).
- Realtime.
- Rate limit y validación de la partida en servidor.
- Top de jugadores, ticker y cifras de la Home con datos reales.
- Abrir o cargar la app sin conexión con el servidor de Next.js (PWA, service worker).
- Subir puntuaciones de `av_scores` anteriores a este spec.
- Panel para administrar juegos.

## Modelo de datos

Migración `supabase/migrations/<timestamp>_create_games_and_scores.sql`, aplicada con el MCP de Supabase.

### `games`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | `text` | PK |
| `title`, `short`, `long`, `cover` | `text` | `not null` |
| `cat` | `text` | `not null`, `check` en `ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS` |
| `color` | `text` | `not null`, `check` en `cyan`, `magenta`, `green`, `yellow` |
| `keyboard_only` | `boolean` | `not null default false` |
| `playable` | `boolean` | `not null default false` |
| `sort_order` | `integer` | `not null` |

La migración inserta los 9 juegos de `GAMES`, en su orden. Solo `asteroides` tiene `playable = true`.

### `scores`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | `uuid` | PK, generado en el cliente |
| `game_id` | `text` | `not null`, FK a `games.id` |
| `name` | `text` | `not null`, 1 a 10 caracteres, no solo espacios |
| `score` | `integer` | `not null`, entre 0 y 1000000 |
| `created_at` | `timestamptz` | `not null default now()` |

Índice en `(game_id, score desc, created_at)`.

### `game_stats`

Vista con `security_invoker = true`. Una fila por juego: `game_id`, `best` (máximo o 0) y `plays` (número de filas).

### Permisos (RLS)

- `games`: solo `select` para `anon` y `authenticated`.
- `scores`: `select` e `insert`. Sin `update` ni `delete`.
- El `insert` solo admite juegos con `playable = true`.
- El cliente no puede fijar `created_at`: permiso de `insert` solo sobre `id`, `game_id`, `name`, `score`.

### Cliente

- Tipos generados en `app/lib/supabase/database.types.ts`.
- `Game` gana `playable?: boolean`. El array `GAMES` marca `asteroides` como `playable: true`.
- `SavedScore` gana `id?: string` y `pending?: boolean`. La clave sigue siendo `av_scores`.

## Comportamiento

### Lectura

- Ranking: Solo las partidas del top, ordenadas por `score` descendente y luego `created_at` ascendente. Un nombre puede repetirse.
- La consulta trae solo las primeras filas (`limit`): siempre 12, en el salón y en el detalle. Las 3 primeras son las destacadas. El respaldo local aplica el mismo límite.
- La posición de la fila propia se calcula con una consulta aparte, porque puede quedar fuera de las 12.
- Fecha con formato `dd/mm/aaaa`.
- Juego sin puntuaciones: texto `Sin puntuaciones aún`.
- Podio con menos de 3 filas: los huecos muestran `---`.
- Fila propia del salón: mejor puntuación real del nombre en sesión y su posición. Se oculta si no tiene ninguna.
- Mientras carga se muestra un esqueleto o estado de carga.

### Sin conexión

Se considera sin conexión cualquier consulta a Supabase que falle. Una respuesta vacía no es un fallo.

- Catálogo: `fetchGames()` y `fetchGame(id)` devuelven los datos de `GAMES`, con sus `best` y `plays` mock. Las pantallas no distinguen el origen y ninguna queda vacía ni muestra error.
- Ranking: aviso `Sin conexión` y las puntuaciones de `av_scores` de ese juego, solo si es jugable.

### Guardado

- Juego jugable: se guarda en `av_scores` con `id` y `pending: true`, y se intenta subir.
- Subida correcta o `id` duplicado: se quita `pending`.
- Error de red: sigue `pending`. El modal indica `Guardada en este equipo. Se subirá al recuperar la conexión.`
- Rechazo por constraint o RLS: se borra la entrada de `av_scores` y el modal muestra error.
- Los pendientes se reintentan al cargar la app y con el evento `online`.
- Juego no jugable: se guarda solo en `av_scores`, como ahora.

## Plan de implementación

Reglas para todos los pasos:

- Leer antes la guía correspondiente en `node_modules/next/dist/docs/app/`.
- Cargar las skills `supabase` y `supabase-postgres-best-practices` antes de tocar la base.
- Usar la skill `/frontend-design` al crear UI.
- Código y comentarios en inglés. Textos de la UI en español.

1. **Esquema.** Crear y aplicar la migración (tablas, índice, vista, RLS y datos de `games`). Generar los tipos y usarlos en `client.ts` y `server.ts`. Prueba: revisar los advisors de Supabase.
2. **Lectura del catálogo.** Crear `app/data/catalog.ts` con `fetchGames()` y `fetchGame(id)`, como único acceso al catálogo. Combinan `games` y `game_stats`; si la consulta falla o supera 5 s, devuelven los datos locales de `GAMES`. Prueba: con una URL de Supabase inválida devuelven los 9 juegos.
3. **Home y biblioteca.** `app/page.tsx` y `app/gallery/page.tsx` obtienen los juegos dentro de `<Suspense>` y los pasan a `Home` y `Library`.
4. **Detalle y reproductor.** Usar `fetchGame(id)`. `generateStaticParams` sigue usando `GAMES`. El reproductor real se elige como hasta ahora.
5. **Guardado.** Añadir `id` y `pending` en `app/data/storage.ts`. Crear `app/data/leaderboard.ts` con la subida de puntuaciones. Actualizar `GameOverModal.tsx`.
6. **Reintento.** Crear `app/components/ScoreSync.tsx` y montarlo en `app/layout.tsx`.
7. **Ranking en detalle.** Añadir en `leaderboard.ts` la consulta del top y usarla en el detalle, con estados vacío y sin conexión.
8. **Ranking en salón.** `HallOfFame.tsx` recibe el catálogo y consulta el ranking por pestaña desde el navegador. Incluye podio, fila propia y estados.
9. **Limpieza.** Borrar `app/data/scores.ts`, mover el tipo `ScoreRow` a `leaderboard.ts` y actualizar la sección de Supabase de `CLAUDE.md`.

## Criterios de aceptación

- [✅] `npm run build` termina sin errores.
- [✅] `npx tsc --noEmit` termina sin errores.
- [✅] `npx eslint --ignore-pattern 'references/**'` termina sin errores.
- [✅] `games` tiene 9 filas y `scores` tiene RLS activado.
- [✅] Cambiar un `title` en la tabla `games` se ve en `/gallery` al recargar.
- [✅] Guardar una partida de `ASTEROIDES` crea una fila en `scores`.
- [✅] Con más de 12 puntuaciones, se muestran solo las 12 mejores, con el top 3 destacado.
- [✅] Esa puntuación aparece en `/salon` y en `/juego/asteroides`, también desde otro navegador.
- [✅] `best` y `plays` de `ASTEROIDES` coinciden con el máximo y el número de filas en `scores`.
- [✅] Guardar en `ROCAS` no crea filas en `scores`.
- [✅] Un juego sin puntuaciones muestra `Sin puntuaciones aún`.
- [✅] Con una URL de Supabase inválida, `/`, `/gallery`, el detalle y el salón cargan con el catálogo de respaldo.
- [✅] En ese caso, el detalle y el salón muestran `Sin conexión` y las puntuaciones locales.
- [✅] Guardar con la red cortada deja la entrada con `pending: true` en `av_scores`.
- [✅] Al recuperar la red, se sube una sola vez.
- [✅] Un `insert` con nombre de 11 caracteres, score negativo, score mayor que 1000000 o juego no jugable es rechazado.
- [✅] Un `update` o `delete` en `scores` con la clave pública no cambia nada.

## Decisiones

- **Sí:** tabla `games` como fuente con conexión y `GAMES` como fuente sin conexión, pedido expresamente. **No:** depender solo de Supabase.
- **Sí:** nombre libre sin Auth. **No:** Auth anónima ni real ahora.
- **Sí:** cada partida es una fila, estilo arcade. **No:** mejor puntuación por nombre.
- **Sí:** `best` y `plays` calculados. **No:** columnas fijas con valores mock.
- **Sí:** solo juegos reales en la base. **No:** partidas simuladas ni datos inventados.
- **Sí:** cola local con reintento. El `id` generado en el cliente evita duplicados.
- **Sí:** `created_at` del servidor. Una puntuación pendiente queda con la fecha de subida.
- **Sí:** constraints y RLS. **No:** rate limit.
- **No:** Realtime. Se consulta al entrar en la pantalla.
- **No:** subir puntuaciones antiguas de `av_scores`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Con insert público se pueden falsear puntuaciones, suplantar nombres o inundar la tabla | Riesgo aceptado. Constraints y RLS limitan el daño. Auth y rate limit en otro spec. |
| El array de respaldo y la tabla `games` se desincronizan | Cada juego nuevo se añade en los dos sitios, en el mismo cambio. |
| `cacheComponents` conserva rutas y deja el ranking antiguo | Volver a consultar al mostrar la pantalla de nuevo. |
| Una consulta colgada bloquea la página | Tiempo límite de 5 s antes de usar el respaldo. |
| El build queda con datos de respaldo | Las consultas se ejecutan en cada petición, dentro de `<Suspense>`. |

## Lo que **no** incluye este spec

- Auth real.
- Realtime.
- Rate limit ni anti-trampas.
- Datos reales en el resto de la Home.
- Modo offline completo de la app.

Cada una de esas cosas, si llega, irá en su propio spec.
