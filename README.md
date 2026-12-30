# ESCALA v2.2 — Calculadora de Casillero e Importación (Venezuela)

Versión optimizada con **contenedor bloqueado anti-desbordamiento (320px a escritorio)**, navegación inferior permanente de 3 zonas y editor limpio de tarifas por casillero.

## Archivos principales que cambiaron en v2.2
Si ya subiste la versión anterior a GitHub, solo necesitas reemplazar estos archivos (o subir todo el ZIP):
1. `index.html` — Interfaz limpia sin textos redundantes ni campos innecesarios.
2. `css/styles.css` — Arquitectura `100dvh` flex de 3 zonas + grillas `minmax(0, 1fr)` que evitan que los botones `+`, `LB` o las casillas de `Tarifas` se salgan de su tarjeta o desplacen la barra inferior.
3. `js/app.js` — Editor de tarifas individual por casillero (`Perla Cargo` / `Zoom` / `Propio`) y guardado con ventana limpia.
4. `sw.js` — Actualizado a `escala-shell-v2.2.0` para renovar automáticamente la caché en teléfonos instalados.
5. `.github/workflows/build-android-aab.yml` — Flujo actualizado a Node.js 24 y `setup-android@v4`.
