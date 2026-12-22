@echo off
chcp 65001 >nul
node "%~dp0sync-skills.mjs" %*
if "%~1"=="" pause
