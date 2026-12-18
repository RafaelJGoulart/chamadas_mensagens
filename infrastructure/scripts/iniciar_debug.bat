@echo off
setlocal

title Prisma - Desenvolvimento

for %%I in ("%~dp0..\..") do set "SISTEMA_DIR=%%~fI"
cd /d "%SISTEMA_DIR%"

where python >nul 2>&1

if %errorlevel% neq 0 (
    echo.
    echo ERRO: Python nao foi encontrado no PATH do computador.
    echo.
    pause
    exit /b 1
)

python "%SISTEMA_DIR%\backend\app.py"

pause