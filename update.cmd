@echo off
cd /d "%~dp0"
git pull --ff-only origin main
echo.
echo Готово! Теперь нажми "Перезагрузить" в about:debugging#/runtime/this-firefox
pause
