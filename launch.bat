@echo off
setlocal
title Fish Speech S2 Pro - CUDA Server (Port 8080)

cd /d "%~dp0"

set "EXE_PATH=build\bin\Release\s2.exe"
set "MODEL_PATH=E:\AI_Models\Voice_Clone_Suite\Fish_Speech_S2\models\s2-pro-q8_0.gguf"
set "TOKENIZER_PATH=E:\AI_Models\Voice_Clone_Suite\Fish_Speech_S2\models\tokenizer.json"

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

echo Starting Fish Speech S2 Pro Server on http://127.0.0.1:8080 ...
"%EXE_PATH%" --server -m "%MODEL_PATH%" -t "%TOKENIZER_PATH%" -c 0 -ngl 36 --codec-follow-backend -P 8080

if errorlevel 1 (
    echo.
    echo [ERROR] Server exited with an error.
    pause
)
