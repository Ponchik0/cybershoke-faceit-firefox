CYBERSHOKE для Firefox / Zen (неофициальный порт)

Установка (временная; сбрасывается после перезапуска, если .xpi не подписан):
1. Откройте about:debugging#/runtime/this-firefox
2. Нажмите «Загрузить временное дополнение…» / Load Temporary Add-on
3. Выберите manifest.json из этой папки или архив .zip/.xpi из GitHub Releases:
   https://github.com/bdiduk-dot/cybershoke-faceit-firefox/releases

Постоянная установка и фоновое автообновление через GitHub (updates.json):
- Требуют подписанный Mozilla AMO (.xpi, канал unlisted) либо браузер с поддержкой
  xpinstall.signatures.required = false (Firefox Developer Edition / Nightly / ESR).
- В главном меню расширения (внизу popup) и в настройках отображается текущая версия
  и кнопка проверки обновлений с GitHub.
- Обновления оригинального Chrome-расширения отслеживаются автоматически через
  GitHub Actions (.github/workflows/sync-cws.yml).

Требуется Firefox/Zen с поддержкой Manifest V3 и MAIN content-script world (128.0+).
