@echo off
cd /d "%~dp0"
if exist "%~dp0.node\node.exe" set "PATH=%~dp0.node;%PATH%"
echo ==== %date% %time% > publicar.log
echo [1/4] Instalando...
call npm install >> publicar.log 2>&1
echo [2/4] Armando la pagina...
call npm run build >> publicar.log 2>&1
echo [3/4] Conectando con Cloudflare (si se abre Chrome, dale Allow)...
call npx wrangler whoami >> publicar.log 2>&1 || call npx wrangler login
echo [4/4] Subiendo a Cloudflare...
call npx wrangler d1 migrations apply ricknomada --remote >> publicar.log 2>&1
call npx wrangler deploy >> publicar.log 2>&1
echo FIN codigo %errorlevel% >> publicar.log
echo.
echo Listo. Ya puedes cerrar esta ventana.
pause
