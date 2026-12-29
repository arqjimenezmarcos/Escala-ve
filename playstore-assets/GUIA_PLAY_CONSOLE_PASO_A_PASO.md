# Guía Paso a Paso para Publicar ESCALA en Google Play Store

Esta guía reúne las respuestas exactas para cada formulario de **Google Play Console** (Seguridad de los datos, Clasificación IARC, Funciones financieras, Público objetivo y Digital Asset Links) para evitar rechazos habituales en la revisión.

---

## Paso 1: Subir el proyecto actualizado a GitHub Pages

1. Sube todos los archivos de este proyecto a la raíz de tu repositorio `arqjimenezmarcos/Escala-ve` (conservando las carpetas `css/`, `js/`, `icons/`, `.well-known/`, `.github/`, `android-twa/` y `playstore-assets/`).
2. Verifica en tu navegador que carguen correctamente estas tres direcciones públicas:
   - App principal: `https://arqjimenezmarcos.github.io/Escala-ve/`
   - Manifiesto PWA: `https://arqjimenezmarcos.github.io/Escala-ve/manifest.json`
   - Política de Privacidad: `https://arqjimenezmarcos.github.io/Escala-ve/privacy.html`

---

## Paso 2: Generar el archivo `.aab` (Android App Bundle)

Tienes **dos formas** de obtener el archivo `.aab` firmado que pide Google Play Console:

### Opción A — Directo en la nube desde tu propio GitHub (sin instalar nada en tu PC)
1. En tu repositorio de GitHub, entra en la pestaña **Actions**.
2. Selecciona **Compilar Android App Bundle (.aab) para Play Store** en la barra izquierda.
3. Pulsa **Run workflow** → deja `2.1.0` y `210` → pulsa el botón verde **Run workflow**.
4. Cuando termine (unos 2 a 3 minutos), descarga el archivo ZIP generado en **Artifacts** (`escala-playstore-release-2.1.0`).
5. Dentro encontrarás:
   - `app-release-bundle.aab` (el archivo oficial que se sube a Google Play Console).
   - `app-release-signed.apk` (para probarlo directamente en tu teléfono).
   - `escala-upload-key.keystore` (**guárdalo en un lugar seguro**: necesitarás la misma llave para futuras actualizaciones, o guarda el contenido de `KEYSTORE_BASE64_PARA_GITHUB_SECRETS.txt` en *Settings → Secrets and variables → Actions* como `ESCALA_KEYSTORE_BASE64`).

### Opción B — Con PWABuilder o Bubblewrap en tu PC
- Entra en `android-twa/` y ejecuta `./build-twa.sh` (Linux/macOS) o `build-twa.bat` (Windows), o introduce `https://arqjimenezmarcos.github.io/Escala-ve/` en **pwabuilder.com** usando el ID de paquete `io.github.arqjimenezmarcos.escala`.

---

## Paso 3: Configurar `assetlinks.json` para Pantalla Completa (sin barra de navegador)

Android verifica la propiedad del dominio buscando `.well-known/assetlinks.json` en la **raíz del dominio** (`https://arqjimenezmarcos.github.io/.well-known/assetlinks.json`).

1. Una vez subas tu primer `.aab` a Google Play Console, ve en Play Console a:
   **Configuración → Integridad de la app → Firma de apps de Play (Play App Signing)**.
2. Copia la huella **Certificado de la clave de firma de la app (SHA-256)** (formato `AA:BB:CC:...`).
3. Pega esa huella SHA-256 dentro de `.well-known/assetlinks.json` reemplazando `REEMPLAZAR_CON_SHA256_DE_GOOGLE_PLAY_CONSOLE_APP_SIGNING`.
4. Si usas el dominio `arqjimenezmarcos.github.io` (sin dominio propio), crea un repositorio público llamado exactamente `arqjimenezmarcos.github.io`, coloca ahí un archivo `.nojekyll` vacío y la carpeta `.well-known/assetlinks.json`. Así `https://arqjimenezmarcos.github.io/.well-known/assetlinks.json` responderá con código `200 OK` y la app Android abrirá en pantalla completa nativa.

---

## Paso 4: Respuestas Exactas en "Contenido de la App" (Google Play Console)

En el menú izquierdo de Play Console → **Política → Contenido de la app**, completa cada sección así:

### 1. Política de privacidad
- **URL:** `https://arqjimenezmarcos.github.io/Escala-ve/privacy.html`

### 2. Anuncios (Ads)
- Selecciona: **No, mi app no contiene anuncios**.

### 3. Acceso a la app (App Access)
- Selecciona: **Todas las funciones están disponibles sin acceso especial** (no requiere usuario ni contraseña).

### 4. Clasificación de contenido (Cuestionario IARC)
- **Correo electrónico:** Tu correo de contacto de desarrollador.
- **Categoría:** **Utilidad, productividad, comunicación u otra** (*Utility, Productivity, Communication, or Other*).
- **Violencia / Sexualidad / Lenguaje soez / Sustancias controladas:** **No** a todas.
- **Interacción de usuarios / Contenido generado por usuarios ( chats, foros ):** **No**.
- **Comparte ubicación física actual con otros usuarios:** **No**.
- **Permite comprar bienes digitales:** **No**.
- **Resultado esperado:** Clasificación **Todos (Everyone / E / PEGI 3)**.

### 5. Público objetivo y contenido (Target Audience)
- **Grupo de edad objetivo:** Marca **18 años y más** (puedes incluir *16-17*, pero **NO marques menores de 13 años**; marcar menores de 13 somete la app al programa *Diseñado para Familias*, que suele rechazar calculadoras comerciales o de compras).
- **¿Podría tu ficha de Play Store atraer sin intención a niños?:** **No**.

### 6. Seguridad de los datos (Data Safety)
- **¿Tu app recopila o comparte alguno de los tipos de datos de usuario requeridos?:** Selecciona **No** (todos los cálculos, tarifas e historial quedan exclusivamente en `localStorage` dentro del teléfono del usuario y no tienes servidor propio que recolecte datos personales).

### 7. Funciones financieras (Financial Features Declaration)
- Marca la opción al final de la lista: **Mi app no proporciona ningún producto ni servicio financiero** (*My app doesn't provide any financial products or services*).
- *Motivo:* ESCALA es estrictamente una calculadora matemática de costos logísticos y conversión de unidades/moneda de solo lectura; no abre cuentas, no mueve dinero, no otorga préstamos ni opera criptomonedas.

### 8. Apps gubernamentales / Salud / Noticias
- **¿Es una app gubernamental?:** **No** (además, la app incluye aviso explícito de no afiliación con el BCV ni entes oficiales).
- **¿Es una app de noticias o salud?:** **No**.

---

## Paso 5: Recursos Gráficos Listos en `playstore-assets/`

En **Crecimiento → Presencia en Google Play → Ficha de Play Store principal**, sube directamente los archivos incluidos en la carpeta `playstore-assets/`:

| Recurso requerido por Google Play | Archivo listo para subir | Especificación verificada |
| :--- | :--- | :--- |
| **Ícono de la app** | `playstore-icon-512x512.png` | `512 × 512 px` PNG 32 bits cuadrado completo (< 1 MB) |
| **Gráfico de funciones** | `feature-graphic-1024x500.png` | `1024 × 500 px` PNG RGB 24 bits (sin transparencia) |
| **Capturas de teléfono (4)** | `screenshot-01...` a `screenshot-04...` | `1080 × 1920 px` PNG RGB 24 bits relación 9:16 |

---

## Nota sobre cuentas personales en Google Play Console
Si tu cuenta de desarrollador de Google Play es **personal** (creada después de noviembre de 2023), recuerda que Google Play exige completar primero una **Prueba cerrada con al menos 12 testers opt-in durante 14 días continuos** antes de habilitar el botón de **Solicitar acceso a Producción**. Sube primero tu `app-release-bundle.aab` al canal de **Prueba cerrada**, comparte el enlace con tus 12 probadores y, tras cumplirse los 14 días, promueve esa misma versión a **Producción** en un clic.
