# SPEC 02 — Home en la raíz y biblioteca en `/gallery`

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-26
> **Objetivo:** Mostrar en `/` la Home del prototipo `references/templates/home-about/home-about/` y mover la biblioteca actual a `/gallery`.

## Alcance

**Dentro:**

- Rutas:

| Pantalla | Ruta | Origen |
| --- | --- | --- |
| Home (nueva) | `/` | `home-about/home.jsx` |
| Biblioteca (movida) | `/gallery` | `app/components/Library.tsx`, sin cambios visuales |

- Home completa, fiel al prototipo: hero con siluetas, "¿Por qué Arcade Vault?", juegos disponibles, cifras, actividad en vivo, precios y llamada final, con animaciones de aparición al hacer scroll.
- Estilos de la Home portados de `home-about/styles.css` a `app/globals.css`.
- Navegación (escritorio y menú móvil): `Inicio`, `Biblioteca`, `Salón de la Fama`, `Acerca de`.
- `Acerca de` se muestra, pero no hace nada al pulsarlo.
- Enlaces actualizados:

| Elemento | Destino |
| --- | --- |
| Logo e `Inicio` | `/` |
| `Biblioteca` (nav y menú móvil) | `/gallery` |
| `VOLVER AL VAULT` (detalle y fin de partida) | `/gallery` |
| `VOLVER A LA BIBLIOTECA` (salón y 404) | `/gallery` |
| Entrar, crear cuenta o jugar como invitado en `/acceso` | `/` (sin cambios) |
| Home: `EXPLORAR JUEGOS`, `VER TODOS LOS JUEGOS`, `INSERTAR MONEDA` | `/gallery` |
| Home: `CREAR CUENTA`, `EMPEZAR GRATIS` | `/acceso` |
| Home: `VER SALÓN` | `/salon` |
| Home: tarjeta de juego | `/juego/[id]` |

**Fuera de alcance (futuros specs):**

- Página `Acerca de` (`about.jsx`), incluido su formulario de contacto. Decisión previa para ese spec: el botón de enviar no hará nada por ahora.
- Datos reales en las cifras, el ticker y el top de jugadores.
- Abrir `/acceso` directamente en la pestaña `CREAR CUENTA`.
- Cambios visuales en la biblioteca, el detalle, el reproductor, el acceso o el salón.

## Modelo de datos

Sin estructuras nuevas, sin cambios en `localStorage` ni migraciones.

- Las tarjetas de la Home usan `GAMES.slice(0, 6)` de `app/data/games.ts`.
- Los textos, cifras, ticker y top de jugadores son constantes fijas, copiadas del prototipo sin cambiar valores.
- Los números se muestran con `toLocaleString("es-ES")`.

## Plan de implementación

Reglas para todos los pasos:

- Leer antes la guía correspondiente en `node_modules/next/dist/docs/app/`.
- Usar la skill `/frontend-design` al crear UI.
- Usar `"use client"` solo en componentes con estado, efectos o eventos.

1. **Ruta `/gallery`.** Crear `app/gallery/page.tsx` que renderice `<Library />`. `/` sigue igual de momento. Prueba: buscar y filtrar en `/gallery`.
2. **Enlaces y navegación.** En `Nav.tsx`, añadir `Inicio` y `Acerca de` (`<a>` sin `href`), apuntar `Biblioteca` a `/gallery` y marcarla activa en `/gallery` y `/juego/*`; `Inicio` activo solo en `/`. Actualizar los enlaces "volver" de `app/juego/[id]/page.tsx`, `GameOverModal.tsx`, `HallOfFame.tsx` y `app/not-found.tsx`.
3. **Estilos.** Copiar a `app/globals.css` los bloques `HOME PAGE` (incluye `.reveal`), `ACTIVITY` y `PRICING` de `home-about/styles.css`, sin duplicar reglas ya existentes.
4. **Home: base.** Crear `app/components/Home.tsx` con hero, siluetas, características, juegos y cifras. Sustituir `app/page.tsx` para renderizarlo.
5. **Home: resto.** Añadir actividad en vivo, precios y llamada final.
6. **Aparición al scroll.** Añadir el `IntersectionObserver` del prototipo (`useReveal`) en un componente cliente, con desconexión al desmontar.

## Criterios de aceptación

- [✅] `npm run build` termina sin errores.
- [✅] `npx tsc --noEmit` termina sin errores.
- [✅] `npx eslint --ignore-pattern 'references/**'` termina sin errores.
- [✅] `/` y `/gallery` no muestran errores en la consola, con y sin sesión.
- [✅] `/` muestra el hero y las secciones 01 a 04 más la llamada final, en el orden del prototipo.
- [✅] A 1280 px y a 375 px, la Home tiene los mismos textos, bloques y orden que el prototipo, sin scroll horizontal.
- [✅] Al hacer scroll aparecen todas las secciones; también tras navegar a otra ruta y volver a `/`.
- [✅] `/` muestra 6 tarjetas de juego y pulsar una abre `/juego/[id]`.
- [✅] Cada botón de la Home lleva al destino de la tabla de enlaces.
- [✅] `/gallery` muestra 8 juegos, y la búsqueda y el filtro funcionan como antes.
- [✅] `Inicio` está activo solo en `/`.
- [✅] `Biblioteca` está activa en `/gallery`, `/juego/[id]` y `/juego/[id]/jugar`.
- [✅] Pulsar `Acerca de` no cambia la URL ni el contenido, en escritorio y en móvil.
- [✅] Los enlaces "volver" de detalle, fin de partida, salón y 404 abren `/gallery`.
- [✅] Entrar o jugar como invitado en `/acceso` lleva a la Home.

## Decisiones

- **Sí:** ruta `/gallery`, en inglés, pedida expresamente aunque el resto de rutas estén en español.
- **Sí:** login e invitado siguen llevando a `/`; los botones "volver" van a `/gallery`, coherentes con su texto.
- **No:** incluir `Acerca de` ahora. Irá en otro spec.
- **Sí:** mostrar `Acerca de` sin acción. La navegación queda como en el prototipo.
- **Sí:** datos de la Home fijos como en el prototipo, aunque las cifras (`12+` juegos) no coincidan con el catálogo de 8.
- **Sí:** estilos en `app/globals.css`, como en SPEC 01. No se reescriben con utilidades de Tailwind.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Las secciones `.reveal` quedan invisibles si el observer no se vuelve a ejecutar al navegar (`cacheComponents` conserva rutas) | Registrar el observer en un efecto del propio componente, limitado a sus nodos, y probar ida y vuelta. |
| Clases del prototipo chocan con reglas ya presentes en `globals.css` | Comparar antes de copiar y revisar las demás pantallas. |
