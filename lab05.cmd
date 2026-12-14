@echo off
setlocal
pushd "%~dp0" || exit /b 2
set "PY=python"
if exist "%LOCALAPPDATA%\venvs\jfet-lab05\Scripts\python.exe" set "PY=%LOCALAPPDATA%\venvs\jfet-lab05\Scripts\python.exe"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
if "%~1"=="" (
    "%PY%" -B -m jfet ui
) else (
    "%PY%" -B -m jfet %*
)
set "CODE=%ERRORLEVEL%"
if "%~1"=="" if not "%CODE%"=="0" pause
popd
exit /b %CODE%
