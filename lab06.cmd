@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -B app.py --open %*
) else (
    py -3 --version >nul 2>nul
    if errorlevel 1 (
        python -B app.py --open %*
    ) else (
        py -3 -B app.py --open %*
    )
)
set "CODE=%ERRORLEVEL%"
popd
if not "%CODE%"=="0" pause
exit /b %CODE%
