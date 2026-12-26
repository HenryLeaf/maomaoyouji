@echo off
chcp 65001 >nul
wsl.exe --cd "%~dp0." bash tools/start.sh
set "rc=%errorlevel%"
if not "%rc%"=="0" echo 更新未完成，请检查 WSL 和启动日志。
pause
exit /b %rc%
