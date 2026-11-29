# CYBERSHOKE Enhancer — Firefox / Zen Port (Unofficial)

Неофициальный порт расширения **CYBERSHOKE Enhancer (FACEIT / Steam)** для **Firefox** и **Zen Browser** (Manifest V3, Gecko 128+) с автообновлением через GitHub и автоматическим отслеживанием обновлений оригинального пакета из Chrome Web Store.

> Расширение не является официальным продуктом CYBERSHOKE и распространяется только как адаптация публичного пакета из [Chrome Web Store](https://chromewebstore.google.com/detail/cybershoke-enhancer-facei/lecdgiabamcdkcpkbddcdkogamnehfbe).

## Что добавлено для Firefox / Zen

- **Адаптация Manifest V3 под Gecko:** `browser_specific_settings.gecko` (`id`, `strict_min_version: 128.0`, `update_url`), `background.scripts` вместо `service_worker`, очистка Chromium-only метаданных.
- **Панель обновлений в меню расширения:**
  - В нижней панели popup (`popup.html`) и в боковом меню настроек (`options.html`) отображается текущая версия, статус (`Актуально` / `Доступна новая версия`), время последней проверки и кнопка **Проверить обновления** с быстрым переходом к установке релиза с GitHub.
- **Фоновый трекинг обновлений (`firefox/updater-bg.js`):** проверяет `updates.json` раз в 6 часов и по нажатию кнопки в меню.
- **Автосинхронизация с Chrome Web Store (`.github/workflows/sync-cws.yml`):** каждые 6 часов проверяет новую версию в CWS (`lecdgiabamcdkcpkbddcdkogamnehfbe`), скачивает `.crx`, накатывает Firefox-патчи (`scripts/apply-firefox-patch.mjs`) и открывает Pull Request.
- **Авторелиз на GitHub (`.github/workflows/release.yml`):** при обновлении `main` собирает `.xpi` и `.zip`, вычисляет `sha256`, обновляет `updates.json` и публикует GitHub Release.

## Установка

### Временная установка (без подписи Mozilla)
1. Откройте `about:debugging#/runtime/this-firefox` в Firefox или Zen Browser.
2. Нажмите **«Загрузить временное дополнение…»** (*Load Temporary Add-on*).
3. Выберите `manifest.json` из корня папки или `.zip` / `.xpi` из [Releases](https://github.com/bdiduk-dot/cybershoke-faceit-firefox/releases).

### Постоянная установка и автообновление (Unlisted Signing)
В стандартном Firefox Release и Zen Browser постоянная установка `.xpi` и фоновое автообновление через `update_url` работают только с **подписанным** `.xpi` (в Firefox Developer Edition / Nightly / ESR можно отключить `xpinstall.signatures.required = false` в `about:config`).

Чтобы GitHub Actions автоматически подписывал `.xpi` при каждом релизе:
1. Создайте API-ключи в [Mozilla Add-ons Developer Hub](https://addons.mozilla.org/developers/addon/api/key/).
2. Добавьте их в **Settings → Secrets and variables → Actions** этого репозитория:
   - `AMO_JWT_ISSUER`
   - `AMO_JWT_SECRET`
3. Запустите workflow **Release Firefox XPI** (или сделайте новый релиз) — в Releases появится подписанный `.xpi`, а `updates.json` обновит его `sha256`.

*(Примечание: Mozilla может запросить исходный код при ручной проверке минифицированных бандлов, если пакет попадёт на ручное ревью.)*

## Локальные команды

```bash
npm run patch     # Применить Firefox-патч к manifest.json, popup.html, options.html
npm run sync:cws  # Проверить и скачать обновление из Chrome Web Store
npm run package   # Собрать .xpi и .zip в dist/ (добавьте -- --update-manifest для обновления updates.json)
npm run lint      # Проверить расширение через web-ext lint
```
