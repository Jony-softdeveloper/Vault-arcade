# CLAUDE.md

Este archivo orienta a Claude Code (claude.ai/code) al trabajar con el código de este repositorio.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntuación. La UI va en español.

Spec Driven Design con `/spec` y `/spec-impl`, skills de https://github.com/Klerith/fernando-skills (instalar: `npx skills@latest add Klerith/fernando-skills`).

## Comandos

```bash
npm run dev      # development server (localhost:3000)
npm run build    # production build
npm run lint     # ESLint
npx tsc --noEmit # type check
```

- `npm run lint` falla ahora por los archivos de `references/`. Para revisar solo la app: `npx eslint --ignore-pattern 'references/**'`.
- No hay framework de tests configurado.

## Estilos
Usa siempre /frontend-design para crear UI.


## Arquitectura

Implementados: MVP visual (SPEC 01), Home (SPEC 02), juego Asteroides (SPEC 03) y catálogo y leaderboard en Supabase (SPEC 04). El resto de juegos son simulados. Specs en `specs/`.

| Ruta | Pantalla |
| --- | --- |
| `/` | Home |
| `/gallery` | Biblioteca |
| `/juego/[id]` | Detalle |
| `/juego/[id]/jugar` | Reproductor (partida simulada) |
| `/acceso` | Acceso (sesión simulada) |
| `/salon` | Salón de la Fama |

- `app/components/`: componentes de UI. `RevealRoot.tsx` gestiona las animaciones de aparición al hacer scroll.
- `app/data/`: `catalog.ts` (catálogo, solo servidor), `leaderboard.ts` (puntuaciones, navegador), `games.ts` (respaldo sin conexión), `home.ts` (mock) y `storage.ts`, único acceso a `localStorage` (`av_user`, `av_scores`).
- `app/globals.css`: tema y estilos.
- Con `cacheComponents` las rutas ocultas siguen vivas: reiniciar estado y observers al volver a mostrarlas.

### Supabase

- Servidor MCP configurado en `.mcp.json`. Dependencias: `@supabase/ssr` y `@supabase/supabase-js`.
- `app/lib/supabase/client.ts`: crea cliente para navegador (`createBrowserClient`). Se usa en Client Components (`"use client"`): formularios, login, realtime.
- `app/lib/supabase/server.ts`: crea cliente de servidor que lee/escribe la sesión en cookies (`await createClient()`). Se usa en Server Components, Server Actions y Route Handlers. Con `cacheComponents`, lo que lo use debe ir dentro de `<Suspense>`.
- `proxy.ts` (raíz) llama a `app/lib/supabase/proxy.ts`, que refresca la sesión en cada petición. No redirige ni protege rutas.
- Tablas `games` y `scores`, vista `game_stats`, con RLS (SPEC 04). SQL en `supabase/migrations/`, ejecutado a mano: no aparece en el historial de migraciones. Tipos en `app/lib/supabase/database.types.ts`.
- El catálogo se lee solo con `fetchGames()` / `fetchGame(id)`; si Supabase falla o tarda más de 5 s, usa `GAMES`. Cada juego nuevo va en `GAMES` y en la tabla `games`, en el mismo cambio.
- Puntuaciones: solo juegos con `playable = true` se suben. Sin conexión quedan `pending` en `av_scores` y `ScoreSync` las reintenta.
- Sin Auth real: la sesión sigue simulada y el `insert` en `scores` es público.
- Variables de entorno en `.env.local` (raíz); plantilla: `.env.template`. Los `.env*` reales están ignorados por git.

### Configuración no estándar (`next.config.ts`)

- `cacheComponents` y `partialPrefetching` activados: cambian las reglas de renderizado y caché. Leer `node_modules/next/dist/docs/app/` antes de obtener datos o crear rutas.
- Tailwind v4 se carga con el loader `@tailwindcss/turbopack`, sin PostCSS ni `tailwind.config`. El tema se define con `@theme` en `app/globals.css`.

### Prototipo de referencia (`references/templates/`)

Referencia de diseño y comportamiento; no es código de la app. Es React 18 + Babel en el navegador (`Arcade Vault.html`), con componentes globales en `window`.

- `app.jsx`: router por hash con las pantallas `biblioteca`, `detalle`, `player`, `auth` y `salon`; sesión y puntuaciones en `localStorage` (`av_user`, `av_scores`).
- `data.jsx`: catálogo mock (`GAMES`, `CATS`) y puntuaciones generadas con `seededScores`.
- `reproductor.jsx`: partida simulada (puntuación aleatoria), sin lógica de juego real.
- `styles.css`: tema visual neón/CRT (variables CSS, fuentes Press Start 2P y JetBrains Mono).
- `home-about/home-about/`: prototipo de la Home y de "Acerca de" (esta última sin implementar).

### Juegos de referencia (`references/started-games/`)

Juegos previos en JavaScript plano (`arkanoid`, `asteroids`, `tetris`), como referencia; aún no integrados en la app.

## Tests
Usa la carpeta `.playwright-snapshoots`, dentro del directorio, para guardar las imagenes tomadas por playwright mcp.
