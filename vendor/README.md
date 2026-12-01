# vendor/

Librerías de terceros alojadas en el propio proyecto (sin CDN, sin seguimiento):

- `libs.js`: paquete ESM minificado con **marked 12** (Markdown → HTML), **DOMPurify 3** (sanitización XSS) y **highlight.js 11** (resaltado; lenguajes comunes de TIC). Se generó con esbuild a partir de los paquetes npm.
- `bootstrap.min.css`: Bootstrap 5.3.3 (licencia MIT, ver `LICENSE-bootstrap.txt`).
- `fonts/`: IBM Plex Sans e IBM Plex Mono (SIL OFL 1.1), vía `@fontsource`.
