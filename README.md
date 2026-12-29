# ESCALA — Calculadora de Casillero e Importación (Venezuela)

Aplicación web progresiva (**PWA**) y proyecto **Android Trusted Web Activity (TWA)** listo para **GitHub Pages** y **Google Play Store**.

## Estructura Modular del Proyecto (Editable directamente en GitHub)

```text
.
├── index.html                  # Interfaz principal semántica (4 pestañas nativas)
├── privacy.html                # Política de Privacidad pública requerida por Google Play
├── manifest.json               # Web App Manifest estático W3C (PWA + Bubblewrap TWA)
├── sw.js                       # Service Worker Offline-First (modo avión / sin señal)
├── .nojekyll                   # Evita procesamiento Jekyll en GitHub Pages
├── css/
│   └── styles.css              # Sistema visual Obsidian OLED y Titanium Daylight
├── js/
│   └── app.js                  # Motor de cálculo, API tasas + caché, consolidador y tarifas
├── icons/                      # Íconos PNG reales (48px a 512px, maskable, Apple Touch y SVG)
├── .well-known/
│   └── assetlinks.json         # Plantilla Digital Asset Links para TWA pantalla completa
├── android-twa/                # Configuración Bubblewrap CLI (API 35) y scripts locales
├── .github/workflows/
│   └── build-android-aab.yml   # Compilador automático en la nube de GitHub -> archivo .AAB
└── playstore-assets/           # Ícono 512x512, Feature Graphic 1024x500, 4 Capturas y Guía Play Console
```

## Cómo modificar la app directamente en GitHub

- **Cambiar tarifas base o agregar casilleros:** Edita el objeto `DEFAULT_TARIFFS` al inicio de `js/app.js`.
- **Ajustar colores, tamaños o tipografía:** Edita las variables `:root` al inicio de `css/styles.css`.
- **Actualizar textos legales:** Edita `privacy.html` y la pestaña `view-settings` en `index.html`.
- **Forzar actualización de caché en teléfonos instalados:** Incrementa `CACHE_NAME` (por ejemplo de `v2.1.0` a `v2.1.1`) en la línea 6 de `sw.js`.

## Cómo compilar el paquete `.aab` para Google Play Store

Consulta la guía completa paso a paso en [`playstore-assets/GUIA_PLAY_CONSOLE_PASO_A_PASO.md`](./playstore-assets/GUIA_PLAY_CONSOLE_PASO_A_PASO.md).
