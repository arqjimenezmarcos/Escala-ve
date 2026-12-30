#!/usr/bin/env bash
set -e
if ! command -v bubblewrap &> /dev/null; then npm install -g @bubblewrap/cli; fi
if [ ! -f "./escala-upload-key.keystore" ]; then
  keytool -genkeypair -v -keystore ./escala-upload-key.keystore -alias escala-key -keyalg RSA -keysize 2048 -validity 10000
fi
bubblewrap update --manifest=./twa-manifest.json
bubblewrap build
