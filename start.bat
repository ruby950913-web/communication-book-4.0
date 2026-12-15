@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 溫心智慧日照家庭聯絡簿系統 V2.0
echo ========================================================
echo   溫心智慧日照家庭聯絡簿暨家屬溝通管理系統 V2.0
echo ========================================================
echo.

set "PATH=%APPDATA%\Antigravity\bin;C:\Users\User\AppData\Roaming\Antigravity\bin;%PATH%"

set "NODE_CMD="
where node >nul 2>nul
if %errorlevel% equ 0 (
    set "NODE_CMD=node"
) else (
    where agy-node >nul 2>nul
    if %errorlevel% equ 0 (
        set "NODE_CMD=agy-node"
    ) else if exist "%APPDATA%\Antigravity\bin\agy-node.cmd" (
        set "NODE_CMD=%APPDATA%\Antigravity\bin\agy-node.cmd"
    ) else if exist "C:\Users\User\AppData\Roaming\Antigravity\bin\agy-node.cmd" (
        set "NODE_CMD=C:\Users\User\AppData\Roaming\Antigravity\bin\agy-node.cmd"
    )
)

if "%NODE_CMD%"=="" (
    echo [錯誤] 找不到 Node.js 或 agy-node 執行環境。
    echo 請先安裝 Node.js 22 以上版本：https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo 使用執行環境：%NODE_CMD%
call "%NODE_CMD%" -v
echo.

if exist "dist\server.cjs" (
    echo 正在啟動系統伺服器，就緒後將自動開啟 http://localhost:3000 ...
    echo 如需停止系統，請關閉此視窗或按 Ctrl+C
    echo.
    set "NODE_ENV=production"
    set "OPEN_BROWSER=1"
    call "%NODE_CMD%" dist\server.cjs
    if %errorlevel% neq 0 (
        echo.
        echo [錯誤] 伺服器執行異常（請確認 Node.js 版本為 22.5 以上且 Port 3000 未被佔用）。
        pause
    )
    exit /b %errorlevel%
)

if not exist "node_modules\" (
    where npm >nul 2>nul
    if %errorlevel% neq 0 (
        echo [錯誤] 找不到 npm 指令且缺少 dist\server.cjs，請安裝 Node.js 22+。
        pause
        exit /b 1
    )
    echo 首次啟動，正在安裝相依套件（npm install）...
    call npm install
    if %errorlevel% neq 0 (
        echo [錯誤] npm install 安裝失敗。
        pause
        exit /b 1
    )
)

echo 正在啟動開發伺服器，就緒後將自動開啟 http://localhost:3000 ...
set "OPEN_BROWSER=1"
call npm run dev
if %errorlevel% neq 0 (
    echo.
    echo [錯誤] 開發伺服器啟動失敗。
    pause
)
