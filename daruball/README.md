# DaruBall

Runner arcade de un toque con retos de programación PLC. HTML + CSS + JavaScript, sin librerías.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura: canvas del juego y pantallas (inicio, pregunta, fin) |
| `style.css` | Estética DaRuVal: negro, blanco, rojo #ED1E2B, Inter + DM Mono |
| `game.js` | Todo el juego, dividido en 9 secciones comentadas |
| `preguntas.js` | Banco de retos. **Borrador: revisar con los socios** |
| `manifest.json` + `sw.js` + `icons/` | Hacen que se pueda instalar en el móvil y funcione sin conexión |

## Probarlo en el ordenador

Abre `index.html` en Chrome. Funciona directamente (en local no se activa la parte de instalación, es normal).
Con VS Code puedes usar la extensión **Live Server** para que se recargue solo al guardar.

## Publicarlo gratis (GitHub Pages)

1. Crea un repositorio nuevo en GitHub (por ejemplo `daruball`) y sube todos los archivos.
2. En el repositorio: **Settings → Pages → Branch: main → Save**.
3. En un par de minutos estará en `https://TU-USUARIO.github.io/daruball/`.

## Instalarlo en Android

1. Abre la dirección de GitHub Pages en **Chrome** desde el móvil.
2. Menú ⋮ → **Instalar aplicación** (o "Añadir a pantalla de inicio").
3. Aparece el icono de DaruBall: se abre a pantalla completa y en horizontal.

## Cambios típicos

- **Preguntas**: edita `preguntas.js` (instrucciones dentro del archivo).
- **Dificultad**: sección 1 de `game.js` (`CONFIG`): velocidad, salto, cada cuántos metros hay estación, vidas…
- **Colores**: `COLORES` en `game.js` y `:root` en `style.css`.
- Si tras publicar un cambio el móvil instalado no lo muestra, cierra y abre la app con conexión. Si aun así no, cambia `daruball-v1` por `daruball-v2` en `sw.js`.
