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

`app/` (App Router) sigue siendo la plantilla de Create Next App. El producto real está por construir a partir del prototipo en `references/templates/`.

### Configuración no estándar (`next.config.ts`)

- `cacheComponents` y `partialPrefetching` activados: cambian las reglas de renderizado y caché. Leer `node_modules/next/dist/docs/app/` antes de obtener datos o crear rutas.
- Tailwind v4 se carga con el loader `@tailwindcss/turbopack`, sin PostCSS ni `tailwind.config`. El tema se define con `@theme` en `app/globals.css`.

### Prototipo de referencia (`references/templates/`)

Referencia de diseño y comportamiento; no es código de la app. Es React 18 + Babel en el navegador (`Arcade Vault.html`), con componentes globales en `window`.

- `app.jsx`: router por hash con las pantallas `biblioteca`, `detalle`, `player`, `auth` y `salon`; sesión y puntuaciones en `localStorage` (`av_user`, `av_scores`).
- `data.jsx`: catálogo mock (`GAMES`, `CATS`) y puntuaciones generadas con `seededScores`.
- `reproductor.jsx`: partida simulada (puntuación aleatoria), sin lógica de juego real.
- `styles.css`: tema visual neón/CRT (variables CSS, fuentes Press Start 2P y JetBrains Mono).

## Tests
Usa la carpeta de .playwright-snapshoots, dentro del directorio, apra gaurdar las imagenes tomadas por playwright mcp.
