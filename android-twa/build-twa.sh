#!/usr/bin/env bash
set -e

echo "=== ESCALA Play Store Builder (Bubblewrap TWA -> .AAB) ==="
echo "Requisitos: Node.js 18+, JDK 17, Android SDK Command-line Tools"

if ! command -v bubblewrap &> /dev/null; then
  echo "Instalando @bubblewrap/cli..."
  npm install -g @bubblewrap/cli
fi

if [ ! -f "./escala-upload-key.keystore" ]; then
  echo "Generando llave de firma (Upload Keystore) para Google Play..."
  keytool -genkeypair -v \
    -keystore ./escala-upload-key.keystore \
    -alias escala-key \
    -keyalg RSA -keysize 2048 -validity 10000
fi

echo "Inicializando y compilando proyecto Android App Bundle (.aab)..."
bubblewrap update --manifest=./twa-manifest.json
bubblewrap build

echo "Listo. Sube app-release-bundle.aab a Google Play Console."
echo "IMPORTANTE: Guarda escala-upload-key.keystore en un lugar seguro."
