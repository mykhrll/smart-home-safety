@echo off
setlocal
set "PROJECT_DIR=%~dp0"
set "NODE_RED_JS=%PROJECT_DIR%nodered_runtime\node_modules\node-red\red.js"
if not exist "%NODE_RED_JS%" (
  echo Node-RED runtime belum terpasang.
  echo Jalankan: cd /d "%PROJECT_DIR%nodered_runtime" ^&^& npm install
  pause
  exit /b 1
)
pushd "%PROJECT_DIR%"
node "%NODE_RED_JS%" --userDir "%PROJECT_DIR%nodered_data" --settings "%PROJECT_DIR%nodered_data\settings.js" --port 1880
popd
pause
