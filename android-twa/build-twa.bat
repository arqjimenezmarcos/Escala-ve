@echo off
where bubblewrap >nul 2>nul
if %errorlevel% neq 0 call npm install -g @bubblewrap/cli
if not exist escala-upload-key.keystore keytool -genkeypair -v -keystore escala-upload-key.keystore -alias escala-key -keyalg RSA -keysize 2048 -validity 10000
call bubblewrap update --manifest=./twa-manifest.json
call bubblewrap build
pause
