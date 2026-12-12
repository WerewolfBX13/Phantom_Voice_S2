@echo off
setlocal
title Phantom Voice S2 - Full Suite Launcher

:: --- Paths (adjust WEBUI_DIR if your Phantom_Voice_S2 folder is elsewhere) ---
set "S2_DIR=E:\AI_Models\Voice_Clone_Suite\Fish_Speech_S2"
set "WEBUI_DIR=E:\AI_Models\Voice_Clone_Suite\Fish_Speech_S2\Phantom_Voice_S2"

set "EXE_PATH=%S2_DIR%\build\bin\Release\s2.exe"
set "MODEL_PATH=%S2_DIR%\models\s2-pro-q8_0.gguf"
set "TOKENIZER_PATH=%S2_DIR%\models\tokenizer.json"

:: --- Validate Files & Folders ---
if not exist "%EXE_PATH%" (
    echo [ERROR] Could not find %EXE_PATH%
    pause
    exit /b 1
)
if not exist "%MODEL_PATH%" (
    echo [ERROR] Could not find %MODEL_PATH%
    pause
    exit /b 1
)
if not exist "%TOKENIZER_PATH%" (
    echo [ERROR] Could not find %TOKENIZER_PATH%
    pause
    exit /b 1
)
if not exist "%WEBUI_DIR%\package.json" (
    echo [ERROR] Could not find Phantom Voice S2 at %WEBUI_DIR%
    echo Edit WEBUI_DIR inside this .bat file to match your folder location.
    pause
    exit /b 1
)

:: --- 1. Start s2.cpp CUDA Backend Server in its own window ---
echo [1/3] Starting Fish Speech S2 Pro CUDA Server (Port 8080)...
start "Fish Speech S2 Server (8080)" /D "%S2_DIR%" cmd /k ""%EXE_PATH%" --server -m "%MODEL_PATH%" -t "%TOKENIZER_PATH%" -c 0 -ngl 36 --codec-follow-backend -P 8080"

:: --- 2. Start Phantom Voice S2 Next.js WebUI in its own window ---
echo [2/3] Starting Phantom Voice S2 WebUI (Port 3000)...
start "Phantom Voice S2 WebUI (3000)" /D "%WEBUI_DIR%" cmd /k "npm run dev"

:: --- 3. Wait a few seconds and open the browser ---
echo [3/3] Opening http://localhost:3000 in your default browser...
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo Both services are launching in separate terminal windows.
echo Close those two terminal windows when you are done.
timeout /t 3 /nobreak >nul
