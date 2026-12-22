@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === 1/4 git fetch origin ===
git fetch origin
echo.
echo === 2/4 git status -sb ===
git status -sb
echo.
echo === 3/4 git pull --ff-only ===
git pull --ff-only
echo.
echo === 4/4 同步技能副本 ===
node "%~dp0tools\sync-skills.mjs"
echo.
echo === 完成，按任意键关闭 ===
pause >nul
