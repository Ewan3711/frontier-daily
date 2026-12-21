@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"

REM Task-04: 本地每日 06:30 抓取 + 加工 + 自动提交（Windows 任务计划程序入口）
cd /d "E:\Joker"
if errorlevel 1 goto fail

set "LOG=docs\daily-run.log"
if not exist "docs" mkdir "docs"

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"') do set "TODAY=%%i"

echo [%date% %time%] ===== run_daily start (%TODAY%) =====>> "%LOG%"

echo [%date% %time%] [1/4] git pull --rebase origin main>> "%LOG%"
git pull --rebase origin main>> "%LOG%" 2>&1
if errorlevel 1 goto fail

echo [%date% %time%] [2/4] python pipeline\build_data.py>> "%LOG%"
python pipeline\build_data.py>> "%LOG%" 2>&1
if errorlevel 1 goto fail

set "CHANGES=%TEMP%\joker_daily_changes.txt"
git status --porcelain -- public-data/ frontend/public/data/ > "%CHANGES%"
for %%F in ("%CHANGES%") do set "CHANGE_SIZE=%%~zF"

if "%CHANGE_SIZE%"=="0" (
  echo [%date% %time%] [3/4] no data changes, skip commit>> "%LOG%"
) else (
  echo [%date% %time%] [3/4] data changed, committing>> "%LOG%"
  git add public-data/ frontend/public/data/
  if errorlevel 1 goto fail
  git commit -m "chore(data): daily update %TODAY%">> "%LOG%" 2>&1
  if errorlevel 1 goto fail
  echo [%date% %time%] [4/4] git push origin main>> "%LOG%"
  git push origin main>> "%LOG%" 2>&1
  if errorlevel 1 goto fail
)

if exist "%CHANGES%" del /q "%CHANGES%"

echo [%date% %time%] ===== run_daily success =====>> "%LOG%"
endlocal
exit /b 0

:fail
set "ERRCODE=%errorlevel%"
echo [%date% %time%] ===== run_daily FAILED (code %ERRCODE%) =====>> "%LOG%"
endlocal
exit /b 1
