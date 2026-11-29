import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const STATE_PATH = path.join(ROOT, "cws-state.json");
const MANIFEST_PATH = path.join(ROOT, "manifest.json");
const PACKAGE_PATH = path.join(ROOT, "package.json");

const CHROMIUM_ONLY_MANIFEST_KEYS = [
  "minimum_chrome_version",
  "key",
  "oauth2",
  "update_url",
  "externally_connectable",
  "side_panel",
  "sandbox",
  "offline_enabled"
];

const UI_HEAD_SNIPPET = [
  '    <link rel="stylesheet" href="/firefox/updater-ui.css">',
  '    <script type="module" src="/firefox/updater-ui.js"></script>'
].join("\n");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function computeVersion(upstreamVersion, ffRevision = 0) {
  return ffRevision > 0 ? `${upstreamVersion}.${ffRevision}` : upstreamVersion;
}

function patchHtmlFile(relPath) {
  const filePath = path.join(ROOT, relPath);
  if (!fs.existsSync(filePath)) return false;

  let html = fs.readFileSync(filePath, "utf8");
  const normalized = html.replace(/\r\n/g, "\n");
  if (normalized.includes('/firefox/updater-ui.js')) {
    return false;
  }

  const newline = html.includes("\r\n") ? "\r\n" : "\n";
  const snippet = UI_HEAD_SNIPPET.replace(/\n/g, newline);

  if (/<\/head>/i.test(html)) {
    html = html.replace(/[ \t]*<\/head>/i, `${snippet}${newline}  </head>`);
  } else {
    html = `${html}${newline}${snippet}${newline}`;
  }

  fs.writeFileSync(filePath, html, "utf8");
  return true;
}

function removeChromeMetadata() {
  const metaDir = path.join(ROOT, "_metadata");
  if (fs.existsSync(metaDir)) {
    fs.rmSync(metaDir, { recursive: true, force: true });
    return true;
  }
  return false;
}

function auditBundles() {
  const warnings = [];
  const checkFiles = [
    "background.js",
    "popup.js",
    "options.js",
    "content-scripts/faceit-main.js",
    "content-scripts/faceit.js",
    "content-scripts/steam.js"
  ];

  for (const rel of checkFiles) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, "utf8");
    if (/\bchrome\.offscreen\b|\bchrome\.sidePanel\b|\bchrome\.declarativeNetRequest\b/.test(content)) {
      warnings.push(`${rel}: detected Chromium-only API reference`);
    }
  }
  return warnings;
}

export function applyFirefoxPatch() {
  const state = readJson(STATE_PATH);
  const manifest = readJson(MANIFEST_PATH);

  const targetVersion = computeVersion(state.upstreamVersion, state.ffRevision);
  state.version = targetVersion;

  for (const key of CHROMIUM_ONLY_MANIFEST_KEYS) {
    delete manifest[key];
  }

  if (Array.isArray(manifest.web_accessible_resources)) {
    manifest.web_accessible_resources = manifest.web_accessible_resources.map((entry) => {
      if (!entry || typeof entry !== "object") return entry;
      const { use_dynamic_url: _drop, ...rest } = entry;
      return rest;
    });
  }

  manifest.version = targetVersion;
  manifest.background = {
    scripts: ["firefox/updater-bg.js", "background.js"]
  };
  manifest.browser_specific_settings = {
    gecko: {
      id: state.addonId,
      strict_min_version: "128.0",
      update_url: `https://raw.githubusercontent.com/${state.repo}/main/updates.json`,
      data_collection_permissions: {
        required: ["none"],
        optional: ["technicalAndInteraction"]
      }
    }
  };

  writeJson(MANIFEST_PATH, manifest);
  writeJson(STATE_PATH, state);

  if (fs.existsSync(PACKAGE_PATH)) {
    const pkg = readJson(PACKAGE_PATH);
    pkg.version = targetVersion;
    writeJson(PACKAGE_PATH, pkg);
  }

  const popupPatched = patchHtmlFile("popup.html");
  const optionsPatched = patchHtmlFile("options.html");
  const metadataRemoved = removeChromeMetadata();
  const warnings = auditBundles();

  console.log(
    JSON.stringify(
      {
        version: targetVersion,
        addonId: state.addonId,
        popupPatched,
        optionsPatched,
        metadataRemoved,
        warnings
      },
      null,
      2
    )
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  applyFirefoxPatch();
}
