@echo off
setlocal
set "PROJECT_DIR=%~dp0"
set "NODE_RED_JS=%PROJECT_DIR%nodered_runtime\node_modules\node-red\red.js"
set "NODE_EXE=C:\Program Files\nodejs\node.exe"

if not exist "%NODE_RED_JS%" (
  echo Node-RED runtime belum terpasang.
  echo Jalankan npm install di folder nodered_runtime.
  exit /b 1
)

if not exist "%NODE_EXE%" (
  echo Node.js tidak ditemukan di "%NODE_EXE%".
  exit /b 1
)

powershell.exe -NoProfile -WindowStyle Hidden -Command "$project = '%PROJECT_DIR%'; $node = '%NODE_EXE%'; $red = Join-Path $project 'nodered_runtime\node_modules\node-red\red.js'; $userDir = Join-Path $project 'nodered_data'; $settings = Join-Path $userDir 'settings.js'; if (Get-NetTCPConnection -LocalPort 1880 -State Listen -ErrorAction SilentlyContinue) { exit 0 }; $launchArgs = ('\"{0}\" --userDir \"{1}\" --settings \"{2}\" --port 1880' -f $red, $userDir, $settings); foreach ($name in @('ELEVENLABS_API_KEY','WHATSAPP_ACCESS_TOKEN','WHATSAPP_PHONE_NUMBER_ID','WHATSAPP_ALERT_TEMPLATE','WHATSAPP_TEMPLATE_LANGUAGE','WHATSAPP_GRAPH_API_VERSION')) { $value = [Environment]::GetEnvironmentVariable($name,'User'); if ($value) { Set-Item -Path ('Env:' + $name) -Value $value } }; Start-Process -FilePath $node -ArgumentList $launchArgs -WorkingDirectory $project -WindowStyle Hidden"
if errorlevel 1 (
  echo Gagal menjalankan Node-RED. Periksa instalasi Node.js dan runtime.
  exit /b 1
)

echo Node-RED berjalan di latar belakang pada port 1880.
echo Jendela ini boleh ditutup.
