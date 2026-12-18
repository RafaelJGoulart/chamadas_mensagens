@echo off
setlocal

title Prisma

for %%I in ("%~dp0..\..") do set "SISTEMA_DIR=%%~fI"
for %%I in ("%SISTEMA_DIR%\..") do set "PENDRIVE_DIR=%%~fI"
set "PYTHON_EXE=%PENDRIVE_DIR%\Python\python.exe"

if not exist "%PYTHON_EXE%" (
    echo.
    echo ERRO: Python portatil nao encontrado.
    echo.
    echo Caminho procurado:
    echo %PYTHON_EXE%
    echo.
    pause
    exit /b 1
)

cd /d "%SISTEMA_DIR%"

if not exist "%SISTEMA_DIR%\backend\app.py" (
    echo.
    echo ERRO: backend\app.py nao encontrado em:
    echo %SISTEMA_DIR%\backend\app.py
    echo.
    echo Copie a pasta SistemaChamadas inteira para o pendrive.
    echo.
    pause
    exit /b 1
)

if not exist "%SISTEMA_DIR%\backend\config.py" (
    echo.
    echo ERRO: copia incompleta no pendrive - falta backend\config.py
    echo.
    echo Apague D:\SistemaChamadas e copie a pasta inteira de novo.
    echo.
    pause
    exit /b 1
)

if not exist "%SISTEMA_DIR%\frontend\dist\index.html" (
    echo.
    echo ERRO: build do React nao encontrado em frontend\dist.
    echo.
    echo No PC, rode:
    echo     cd frontend
    echo     npm.cmd run build
    echo.
    echo Depois copie a pasta frontend\dist junto para o pendrive.
    echo.
    pause
    exit /b 1
)

rem Garante que "from config import ..." funcione em qualquer Python portatil
set "PYTHONPATH=%SISTEMA_DIR%\backend"

echo.
echo Iniciando o Prisma...
echo Servidor: http://127.0.0.1:5000
echo Para encerrar: pressione CTRL+C nesta janela.
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:5000'"

"%PYTHON_EXE%" "%SISTEMA_DIR%\backend\app.py"

echo.
echo O sistema foi encerrado.
pause
exit /b 0