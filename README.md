# CYBERSHOKE Enhancer — Firefox / Zen

Порт расширения CYBERSHOKE Enhancer (FACEIT / Steam) для **Firefox** и **Zen Browser** (Manifest V3) с проверкой обновлений в меню расширения и автосинхронизацией с Chrome Web Store.

## Установка (за 30 секунд)

1. Скачай свежий `.zip` из [**Releases**](https://github.com/Ponchik0/cybershoke-faceit-firefox/releases) *(или клонируй/скачай этот репозиторий)*.
2. Открой в адресной строке браузера:
   ```text
   about:debugging#/runtime/this-firefox
   ```
3. Нажми **«Загрузить временное дополнение…»** (*Load Temporary Add-on…*).
4. Выбери скачанный `.zip` архив **или** файл `manifest.json` из папки с сурсами.

> **Важно:** в обычном Firefox / Zen временное дополнение сбрасывается после закрытия браузера (нужно заново выбрать `.zip` или `manifest.json`). Для постоянной установки и фонового автообновления через `updates.json` нужен подписанный `.xpi` (либо браузер с `xpinstall.signatures.required = false`, например Firefox Developer Edition / Nightly).

## Как обновить без сброса настроек

Когда выйдет новая версия, **не нужно удалять старую версию** расширения:
1. Скачай новый `.zip` архив из [**Releases**](https://github.com/Ponchik0/cybershoke-faceit-firefox/releases).
2. Открой `about:debugging#/runtime/this-firefox`, снова нажми **«Загрузить временное дополнение…»** (*Load Temporary Add-on…*) и выбери новый `.zip` (или обновлённый `manifest.json`).
3. Расширение обновится поверх текущей установки — настройки и подключение FACEIT сохранятся.

## Что внутри

- **Обои для FACEIT и Мастерская (`v1.0.6`):** живые анимированные шейдеры, встроенный поиск в Wallhaven, загрузка своих MP4 / WebM / GIF / PNG / JPG (или по HTTPS-ссылке), автосмена, цветокоррекция/фильтры и live-настройка прозрачности панелей FACEIT (кнопка иконки в шапке popup).
- **Обновления в меню:** в нижней панели главного меню (`popup`) и в настройках отображается текущая версия и кнопка проверки обновлений с GitHub.
- [`.github/workflows/sync-cws.yml`](.github/workflows/sync-cws.yml) каждые 6 часов отслеживает обновления оригинального Chrome-расширения (`lecdgiabamcdkcpkbddcdkogamnehfbe`), применяет Firefox-патч и открывает PR.
- [`.github/workflows/release.yml`](.github/workflows/release.yml) при обновлении `main` автоматически собирает `.xpi` / `.zip`, обновляет `updates.json` и публикует релиз (если в Secrets репозитория добавлены `AMO_JWT_ISSUER` и `AMO_JWT_SECRET`, релиз автоматически подписывается через Mozilla AMO `unlisted`).
