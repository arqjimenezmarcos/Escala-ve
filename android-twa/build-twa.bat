@echo off
echo === ESCALA Play Store Builder (Bubblewrap TWA - Windows) ===
where bubblewrap >nul 2>nul
if %errorlevel% neq 0 (
  echo Instalando @bubblewrap/cli...
  call npm install -g @bubblewrap/cli
)

if not exist escala-upload-key.keystore (
  echo Generando llave de firma Upload Keystore...
  keytool -genkeypair -v -keystore escala-upload-key.keystore -alias escala-key -keyalg RSA -keysize 2048 -validity 10000
)

call bubblewrap update --manifest=./twa-manifest.json
call bubblewrap build
echo Listo. Sube app-release-bundle.aab a Google Play Console.
pause
