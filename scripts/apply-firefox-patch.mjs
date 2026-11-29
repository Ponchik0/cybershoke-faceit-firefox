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

export function compareVersions(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va < vb ? -1 : 1;
  }
  return 0;
}

export function computeVersion(upstreamVersion, ffRevision = 0, portBaseVersion = null) {
  const base =
    portBaseVersion && compareVersions(portBaseVersion, upstreamVersion) > 0
      ? portBaseVersion
      : upstreamVersion;
  return ffRevision > 0 ? `${base}.${ffRevision}` : base;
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

function ensureHostPermissions(list = []) {
  const next = Array.isArray(list) ? [...list] : [];
  for (const origin of ["https://wallhaven.cc/*", "https://*.wallhaven.cc/*"]) {
    if (!next.includes(origin)) next.push(origin);
  }
  return next;
}

function ensureWebAccessibleResources(list = []) {
  const cleaned = (Array.isArray(list) ? list : []).map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const { use_dynamic_url: _drop, ...rest } = entry;
    return rest;
  });

  const hasFrame = cleaned.some(
    (entry) => Array.isArray(entry?.resources) && entry.resources.includes("firefox/wallpaper-frame.html")
  );
  if (!hasFrame) {
    cleaned.push({
      resources: ["firefox/wallpaper-frame.html"],
      matches: ["https://www.faceit.com/*"]
    });
  }
  return cleaned;
}

function ensureContentScripts(list = []) {
  const next = Array.isArray(list) ? [...list] : [];
  const hasScript = (scriptPath) =>
    next.some((entry) => Array.isArray(entry?.js) && entry.js.includes(scriptPath));

  if (!hasScript("firefox/wallpaper-main.js")) {
    next.push({
      matches: ["https://www.faceit.com/*"],
      run_at: "document_start",
      js: ["firefox/wallpaper-main.js"],
      world: "MAIN"
    });
  }

  if (!hasScript("firefox/wallpaper-faceit.js")) {
    next.push({
      matches: ["https://www.faceit.com/*"],
      run_at: "document_idle",
      js: ["firefox/wallpaper-faceit.js"]
    });
  }

  if (!hasScript("firefox/kda-avg-faceit.js")) {
    next.push({
      matches: ["https://www.faceit.com/*"],
      run_at: "document_idle",
      js: ["firefox/kda-avg-faceit.js"]
    });
  }

  return next;
}

function patchFaceitLevelColors() {
  const full = path.join(ROOT, "content-scripts/faceit.js");
  if (!fs.existsSync(full)) return false;
  let text = fs.readFileSync(full, "utf8");
  let changed = false;

  if (!text.includes("_csxApplyLvl")) {
    const target =
      "var ui={...si},di=new Set,fi=!1;function pi(e,t){let n=li(e,t),r=n.version!==ui[e].version;return ui[e]=n,r}function M(e){return ui[e]}async function mi(){let e=await l.storage.local.get(ii.map(ci));for(let t of ii)pi(t,e[ci(t)]);return ui}function hi(e,t){if(t===`local`)for(let t of ii){let n=e[ci(t)];if(n&&pi(t,n.newValue)){ai.debug(`config \"${t}\" updated to v${ui[t].version}`);for(let e of di)e(t)}}}";

    const replacement =
      "var ui={...si},di=new Set,fi=!1,_csxLvl=null;function _csxApplyLvl(e){if(!e||!_csxLvl||_csxLvl.enabled!==!0||!_csxLvl.colors)return e;return{...e,levels:e.levels.map(t=>{let n=_csxLvl.colors[t.level];return typeof n==`string`&&/^#[0-9a-f]{6}$/i.test(n.trim())?{...t,color:n.trim(),colorEnd:n.trim(),glow:t.glow??(t.level>=14?3:0)}:t})}}function pi(e,t){let n=li(e,t),r=n.version!==ui[e].version;return ui[e]=n,r}function M(e){return e===`levels`?_csxApplyLvl(ui[e]):ui[e]}async function mi(){let e=await l.storage.local.get([...ii.map(ci),`csxLevelColors`]);_csxLvl=e.csxLevelColors||null;for(let t of ii)pi(t,e[ci(t)]);return ui}function hi(e,t){if(t===`local`){if(e.csxLevelColors){_csxLvl=e.csxLevelColors.newValue||null;for(let e of di)e(`levels`)}for(let t of ii){let n=e[ci(t)];if(n&&pi(t,n.newValue)){ai.debug(`config \"${t}\" updated to v${ui[t].version}`);for(let e of di)e(t)}}}}";

    if (!text.includes(target)) {
      throw new Error("patchFaceitLevelColors: target snippet not found in content-scripts/faceit.js");
    }
    text = text.replace(target, replacement);
    changed = true;
  }

  const fkTarget = "function Fk(e,t=ns){if(!b(e))return null;let n=ss(e,t);return n>10?n:null}";
  const fkReplacement =
    "function Fk(e,t=ns){if(!b(e))return null;let n=ss(e,t);return(_csxLvl&&_csxLvl.enabled===!0)||n>10?n:null}";
  if (text.includes(fkTarget)) {
    text = text.replace(fkTarget, fkReplacement);
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(full, text, "utf8");
  }
  return changed;
}

function patchFaceitKdaAvg() {
  const full = path.join(ROOT, "content-scripts/faceit.js");
  if (!fs.existsSync(full)) return false;
  let text = fs.readFileSync(full, "utf8");
  let changed = false;

  if (text.includes('"form.kda":`AVG K/D/A`')) {
    text = text.replaceAll('"form.kda":`AVG K/D/A`', '"form.kda":`K/D/A`');
    changed = true;
  }

  const target = "function FT(e,t,n,r){let i=e.matches===0;return _T(t).map(t=>{let a=V(yT[t]),o=V(DT[t])";
  const replacement =
    "function FT(e,t,n,r){let i=e.matches===0;return _T(t).map(t=>{let a=t===`kda`&&e.kda&&b(e.kda.kills)?`AVG ${zf(e.kda.kills,1)}`:V(yT[t]),o=V(DT[t])";

  if (text.includes(target)) {
    text = text.replace(target, replacement);
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(full, text, "utf8");
  }
  return changed;
}

function patchFaceitRecentElo() {
  const full = path.join(ROOT, "content-scripts/faceit.js");
  if (!fs.existsSync(full)) return false;
  let text = fs.readFileSync(full, "utf8");
  if (text.includes("eloDelta:b(d)?Math.round(d):null")) return false;

  const targetCss1 =
    ".qz5iws9{color:var(--qi0qt50);letter-spacing:.05em;text-transform:uppercase;grid-template-columns:62px 20px 44px minmax(0,1fr);gap:8px;";
  const replCss1 =
    ".qz5iws9{color:var(--qi0qt50);letter-spacing:.05em;text-transform:uppercase;grid-template-columns:56px 56px 42px minmax(0,1fr);gap:6px;";

  const targetCss2 =
    "border-radius:6px;grid-template-columns:62px 20px 44px minmax(0,1fr);align-items:center;gap:8px;";
  const replCss2 =
    "border-radius:6px;grid-template-columns:56px 56px 42px minmax(0,1fr);align-items:center;gap:6px;";

  const targetXc =
    "let e=WC(n,[`endTime`,`end_time`]),i=x(WC(n,[`teamScore`,`team_score`]),NaN),a=x(WC(n,[`opponentTeamScore`,`opponent_team_score`]),NaN),o=C(n.map);r.push({matchId:C(WC(n,[`matchId`,`match_id`])),endTime:typeof e==`string`?Date.parse(e)||0:Math.max(0,x(e)),win:w(WC(n,[`win`,`result`])),score:b(i)&&b(a)&&i>=0&&a>=0?`${Math.round(i)}:${Math.round(a)}`:``,kills:Math.max(0,x(n.kills)),deaths:Math.max(0,x(n.deaths)),assists:Math.max(0,x(n.assists)),mapId:o,mapName:o.length>0?GC(o,t):``})";
  const replXc =
    "let e=WC(n,[`endTime`,`end_time`]),i=x(WC(n,[`teamScore`,`team_score`]),NaN),a=x(WC(n,[`opponentTeamScore`,`opponent_team_score`]),NaN),o=C(n.map),d=x(WC(n,[`eloDelta`,`elo_delta`]),NaN);r.push({matchId:C(WC(n,[`matchId`,`match_id`])),endTime:typeof e==`string`?Date.parse(e)||0:Math.max(0,x(e)),win:w(WC(n,[`win`,`result`])),score:b(i)&&b(a)&&i>=0&&a>=0?`${Math.round(i)}:${Math.round(a)}`:``,kills:Math.max(0,x(n.kills)),deaths:Math.max(0,x(n.deaths)),assists:Math.max(0,x(n.assists)),mapId:o,mapName:o.length>0?GC(o,t):``,eloDelta:b(d)?Math.round(d):null})";

  const targetTt =
    "function TT({href:e,time:t,win:n,score:r,end:i,photo:a}){let{date:o,time:s}=wT(t),c=n===null?CT.none:n?CT.win:CT.lose,l=(0,U.jsxs)(U.Fragment,{children:[a?(0,U.jsx)(`span`,{className:`qjnpqj4`,style:{backgroundImage:`url(\"${a}\")`},\"aria-hidden\":`true`}):null,(0,U.jsxs)(`span`,{className:`qqaepsw`,children:[o,(0,U.jsx)(`span`,{className:`qli0tis`,children:s})]}),(0,U.jsx)(`span`,{className:`qzpf8zz`,children:n===null?`-`:V(n?`encounters.win`:`encounters.loss`)}),(0,U.jsx)(`b`,{className:`qk9yww0`,children:r||`-`}),(0,U.jsx)(`span`,{className:`qv36sc1`,children:i})]})";
  const replTt =
    "function TT({href:e,time:t,win:n,score:r,end:i,photo:a,eloDelta:d}){let{date:o,time:s}=wT(t),c=n===null?CT.none:n?CT.win:CT.lose,u=b(d)?(0,U.jsx)(`span`,{style:{fontSize:`11px`,fontWeight:700,fontVariantNumeric:`tabular-nums`,color:d>0?`#4ade80`:d<0?`#f87171`:`var(--qi0qt50)`},children:d>0?`+${d}`:String(d)}):null,l=(0,U.jsxs)(U.Fragment,{children:[a?(0,U.jsx)(`span`,{className:`qjnpqj4`,style:{backgroundImage:`url(\"${a}\")`},\"aria-hidden\":`true`}):null,(0,U.jsxs)(`span`,{className:`qqaepsw`,children:[o,(0,U.jsx)(`span`,{className:`qli0tis`,children:s})]}),(0,U.jsxs)(`span`,{style:{display:`inline-flex`,alignItems:`center`,gap:`4px`,whiteSpace:`nowrap`},children:[(0,U.jsx)(`span`,{className:`qzpf8zz`,style:{flexShrink:0},children:n===null?`-`:V(n?`encounters.win`:`encounters.loss`)}),u]}),(0,U.jsx)(`b`,{className:`qk9yww0`,children:r||`-`}),(0,U.jsx)(`span`,{className:`qv36sc1`,children:i})]})";

  const targetQt =
    "t.matches.map((e,t)=>(0,U.jsx)(TT,{href:e.matchId?UT(n,e.matchId):null,time:e.endTime,win:e.win,score:e.score,photo:hc(e.mapId),";
  const replQt =
    "t.matches.map((e,t)=>(0,U.jsx)(TT,{href:e.matchId?UT(n,e.matchId):null,time:e.endTime,win:e.win,score:e.score,eloDelta:e.eloDelta,photo:hc(e.mapId),";

  for (const [label, pat] of [
    ["css1", targetCss1],
    ["css2", targetCss2],
    ["xc", targetXc],
    ["tt", targetTt],
    ["qt", targetQt]
  ]) {
    if (!text.includes(pat)) {
      throw new Error(`patchFaceitRecentElo: ${label} snippet not found`);
    }
  }

  text = text
    .replace(targetCss1, replCss1)
    .replace(targetCss2, replCss2)
    .replace(targetXc, replXc)
    .replace(targetTt, replTt)
    .replace(targetQt, replQt);

  fs.writeFileSync(full, text, "utf8");
  return true;
}

function patchFaceitBackgroundAuto() {
  const full = path.join(ROOT, "content-scripts/faceit.js");
  if (!fs.existsSync(full)) return false;
  let text = fs.readFileSync(full, "utf8");
  if (text.includes("csx:copyToClipboard")) return false;

  const targetCopy =
    "function HS(e,t=0){let n=e.auto?{remaining:t,onCancel:()=>qS(e)}:null;e.ui.update((0,H.createElement)(vS,{text:e.text,copied:e.copied,onCopy:()=>void US(e),auto:n})),e.auto?.overlay&&e.auto.overlay.update((0,H.createElement)(kc,{remaining:t,total:e.auto.total,onCancel:()=>qS(e),labels:LS}))}async function US(e){try{await navigator.clipboard.writeText(e.text)}catch(e){PS.warn(`clipboard write failed`,e);return}await MS(yS,e.matchId).catch(e=>PS.warn(`copied mark failed`,e)),RS===e&&(e.copied=!0,HS(e,e.auto?OS(e.auto.deadline,Date.now()):0),e.flash!==null&&clearTimeout(e.flash),e.flash=setTimeout(()=>{RS===e&&(e.copied=!1,e.flash=null,HS(e,e.auto?OS(e.auto.deadline,Date.now()):0))},xS))}function WS(e){document.hasFocus()?US(e):(zS&&window.removeEventListener(`focus`,zS),zS=()=>{zS=null,RS===e&&US(e)},window.addEventListener(`focus`,zS,{once:!0}))}";

  const replacementCopy =
    "function HS(e,t=0){let n=e.auto?{remaining:t,onCancel:()=>qS(e)}:null;e.ui.update((0,H.createElement)(vS,{text:e.text,copied:e.copied,onCopy:()=>void US(e,!0),auto:n})),e.auto?.overlay&&e.auto.overlay.update((0,H.createElement)(kc,{remaining:t,total:e.auto.total,onCancel:()=>qS(e),labels:LS}))}async function US(e,t){let n=!1;if(document.hasFocus()){try{await navigator.clipboard.writeText(e.text),n=!0}catch(r){}}if(!n){let r=await l.runtime.sendMessage({type:`csx:copyToClipboard`,text:e.text}).catch(()=>null);if(r&&r.ok){n=!0}else if(t&&r&&r.needsPermission&&l.permissions&&l.permissions.request){let i=await l.permissions.request({permissions:[`clipboardWrite`]}).catch(()=>!1);if(i){try{await navigator.clipboard.writeText(e.text),n=!0}catch(r){let a=await l.runtime.sendMessage({type:`csx:copyToClipboard`,text:e.text}).catch(()=>null);a&&a.ok&&(n=!0)}}}else if(r&&r.needsPermission&&!document.hasFocus()){zS&&window.removeEventListener(`focus`,zS),zS=()=>{zS=null,RS===e&&US(e,!1)},window.addEventListener(`focus`,zS,{once:!0})}}if(!n){try{await navigator.clipboard.writeText(e.text),n=!0}catch(r){PS.warn(`clipboard write failed`,r)}}if(!n)return;await MS(yS,e.matchId).catch(e=>PS.warn(`copied mark failed`,e)),RS===e&&(e.copied=!0,HS(e,e.auto?OS(e.auto.deadline,Date.now()):0),e.flash!==null&&clearTimeout(e.flash),e.flash=setTimeout(()=>{RS===e&&(e.copied=!1,e.flash=null,HS(e,e.auto?OS(e.auto.deadline,Date.now()):0))},xS))}function WS(e){US(e,!1)}";

  const targetFocusConnect =
    "function XS(e,t){document.hasFocus()?YS(e,t):(HS(e,0),t.focus=()=>{t.focus=null,YS(e,t)},window.addEventListener(`focus`,t.focus,{once:!0}))}";

  const replacementFocusConnect =
    "function XS(e,t){YS(e,t)}";

  if (!text.includes(targetCopy)) {
    throw new Error("patchFaceitBackgroundAuto: targetCopy not found in content-scripts/faceit.js");
  }
  if (!text.includes(targetFocusConnect)) {
    throw new Error("patchFaceitBackgroundAuto: targetFocusConnect not found in content-scripts/faceit.js");
  }

  text = text.replace(targetCopy, replacementCopy).replace(targetFocusConnect, replacementFocusConnect);
  fs.writeFileSync(full, text, "utf8");
  return true;
}

export function applyFirefoxPatch() {
  const state = readJson(STATE_PATH);
  const manifest = readJson(MANIFEST_PATH);

  const targetVersion = computeVersion(
    state.upstreamVersion,
    state.ffRevision,
    state.portBaseVersion
  );
  state.version = targetVersion;

  for (const key of CHROMIUM_ONLY_MANIFEST_KEYS) {
    delete manifest[key];
  }

  manifest.version = targetVersion;
  manifest.host_permissions = ensureHostPermissions(manifest.host_permissions);
  manifest.web_accessible_resources = ensureWebAccessibleResources(manifest.web_accessible_resources);
  manifest.content_scripts = ensureContentScripts(manifest.content_scripts);
  manifest.background = {
    scripts: ["firefox/updater-bg.js", "firefox/wallpaper-bg.js", "firefox/auto-bg.js", "background.js"]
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
  const faceitLevelsPatched = patchFaceitLevelColors();
  const faceitBgAutoPatched = patchFaceitBackgroundAuto();
  const faceitKdaAvgPatched = patchFaceitKdaAvg();
  const faceitRecentEloPatched = patchFaceitRecentElo();
  const metadataRemoved = removeChromeMetadata();
  const warnings = auditBundles();

  console.log(
    JSON.stringify(
      {
        version: targetVersion,
        addonId: state.addonId,
        popupPatched,
        optionsPatched,
        faceitLevelsPatched,
        faceitBgAutoPatched,
        faceitKdaAvgPatched,
        faceitRecentEloPatched,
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
