import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CHANGELOG_PATH = path.join(ROOT, "CHANGELOG.md");

function parseArgs(argv) {
  const args = argv.slice(2);
  const getVal = (flag) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
  };
  return {
    version: getVal("--version"),
    upstream: getVal("--upstream"),
    signed: getVal("--signed") === "true",
    outFile: getVal("--out")
  };
}

function extractChangelogSection(version) {
  if (!fs.existsSync(CHANGELOG_PATH)) return null;
  const content = fs.readFileSync(CHANGELOG_PATH, "utf8").replace(/\r\n/g, "\n");
  const headerRe = new RegExp(`^## v${version.replace(/\./g, "\\.")}\\s*$`, "m");
  const match = headerRe.exec(content);
  if (!match) return null;

  const start = match.index + match[0].length;
  const rest = content.slice(start);
  const nextMatch = /^## v\d+/m.exec(rest);
  const section = (nextMatch ? rest.slice(0, nextMatch.index) : rest).trim();
  return section.replace(/\n---\s*$/, "").trim();
}

export function buildReleaseNotes({ version, upstream, signed }) {
  const customSection = extractChangelogSection(version);

  const bodySection =
    customSection ||
    [
      "### Что добавлено",
      `- **Синхронизация с Chrome Web Store:** обновлена базовая сборка CYBERSHOKE Enhancer до **v${upstream}**.`,
      "",
      "### Что исправлено",
      "- **Совместимость Firefox / Zen:** автоматически применены патчи `manifest.json`, автообновления и системы обоев FACEIT."
    ].join("\n");

  const importantFooter = signed
    ? "✅ **Подписанный `.xpi` (AMO Unlisted):** устанавливается напрямую в Firefox / Zen Browser и автоматически обновляется в фоне через GitHub `updates.json`."
    : "ℹ️ **Важно по установке и автообновлению:** текущая сборка **не подписана Mozilla AMO**. В обычном Firefox / Zen ставится временно через `about:debugging#/runtime/this-firefox` (файл `.zip` или `manifest.json`). Для фонового автообновления без ручной скачки добавь секреты `AMO_JWT_ISSUER` и `AMO_JWT_SECRET` в настройки GitHub Actions (или используй Firefox Developer Edition / Nightly с `xpinstall.signatures.required = false`).";

  return [
    `## CYBERSHOKE Enhancer для Firefox / Zen — **v${version}**`,
    "",
    `**Базовая версия Chrome Web Store:** \`v${upstream}\``,
    "",
    bodySection,
    "",
    "### Файлы релиза",
    `- \`cybershoke-faceit-firefox-${version}.xpi\` — пакет расширения для Firefox / Zen`,
    `- \`cybershoke-faceit-firefox-${version}.zip\` — архив для распаковки / \`about:debugging\``,
    "",
    "---",
    "",
    `> ${importantFooter}`
  ].join("\n");
}

const opts = parseArgs(process.argv);
if (opts.version) {
  const state = JSON.parse(fs.readFileSync(path.join(ROOT, "cws-state.json"), "utf8"));
  const notes = buildReleaseNotes({
    version: opts.version,
    upstream: opts.upstream || state.upstreamVersion || "1.0.5",
    signed: opts.signed
  });
  if (opts.outFile) {
    fs.writeFileSync(opts.outFile, `${notes}\n`, "utf8");
  } else {
    process.stdout.write(`${notes}\n`);
  }
}
