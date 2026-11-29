import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const STAGE_DIR = path.join(DIST_DIR, "unpacked");
const STATE_PATH = path.join(ROOT, "cws-state.json");
const MANIFEST_PATH = path.join(ROOT, "manifest.json");
const UPDATES_PATH = path.join(ROOT, "updates.json");

const EXCLUDE_ENTRIES = new Set([
  ".git",
  ".github",
  ".gitignore",
  "_metadata",
  "cws-state.json",
  "dist",
  "node_modules",
  "package-lock.json",
  "package.json",
  "scripts",
  "updates.json",
  "README.md",
  "README_RU.txt",
  "CHANGELOG.md",
  "update.cmd"
]);

function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = {
    stageOnly: args.includes("--stage-only"),
    updateManifest: args.includes("--update-manifest"),
    signedXpi: null,
    signed: args.includes("--signed")
  };
  const signedIdx = args.indexOf("--signed-xpi");
  if (signedIdx !== -1 && args[signedIdx + 1]) {
    opts.signedXpi = args[signedIdx + 1];
    opts.signed = true;
  }
  return opts;
}

function findPythonExecutable() {
  for (const candidate of ["python3", "python"]) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch {
      // Try next executable name.
    }
  }
  throw new Error("Python 3 is required to pack XPI/ZIP archives");
}

function stageExtensionFiles() {
  fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  fs.mkdirSync(STAGE_DIR, { recursive: true });

  for (const entry of fs.readdirSync(ROOT)) {
    if (EXCLUDE_ENTRIES.has(entry) || entry.endsWith(".xpi") || entry.endsWith(".crx")) continue;
    fs.cpSync(path.join(ROOT, entry), path.join(STAGE_DIR, entry), { recursive: true });
  }
}

function createArchive(sourceDir, outFile) {
  const py = findPythonExecutable();
  const pyScript = [
    "import os, sys, zipfile",
    "src, out = sys.argv[1], sys.argv[2]",
    "with zipfile.ZipFile(out, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:",
    "    for root, dirs, files in os.walk(src):",
    "        dirs.sort()",
    "        for name in sorted(files):",
    "            full = os.path.join(root, name)",
    "            rel = os.path.relpath(full, src).replace(os.sep, '/')",
    "            zf.write(full, rel)"
  ].join("\n");
  execFileSync(py, ["-c", pyScript, sourceDir, outFile], { stdio: "inherit" });
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function updateManifestFiles({ version, addonId, strictMin, repo, xpiFileName, sha256, signed }) {
  const updates = fs.existsSync(UPDATES_PATH)
    ? JSON.parse(fs.readFileSync(UPDATES_PATH, "utf8"))
    : { addons: {} };

  if (!updates.addons || typeof updates.addons !== "object") updates.addons = {};
  if (!updates.addons[addonId]) updates.addons[addonId] = { updates: [] };

  const list = Array.isArray(updates.addons[addonId].updates)
    ? updates.addons[addonId].updates
    : [];

  const nextEntry = {
    version,
    update_link: `https://github.com/${repo}/releases/download/v${version}/${xpiFileName}`,
    update_hash: `sha256:${sha256}`,
    applications: {
      gecko: {
        strict_min_version: strictMin
      }
    }
  };

  const existingIndex = list.findIndex((item) => item?.version === version);
  if (existingIndex >= 0) {
    list[existingIndex] = nextEntry;
  } else {
    list.push(nextEntry);
  }

  updates.addons[addonId].updates = list;
  fs.writeFileSync(UPDATES_PATH, `${JSON.stringify(updates, null, 2)}\n`, "utf8");

  const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  state.signed = Boolean(signed);
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function main() {
  const opts = parseArgs(process.argv);
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));

  const version = String(manifest.version);
  const addonId = String(manifest.browser_specific_settings?.gecko?.id || state.addonId);
  const strictMin = String(manifest.browser_specific_settings?.gecko?.strict_min_version || "128.0");
  const xpiName = `cybershoke-faceit-firefox-${version}.xpi`;
  const zipName = `cybershoke-faceit-firefox-${version}.zip`;

  fs.mkdirSync(DIST_DIR, { recursive: true });
  stageExtensionFiles();

  if (opts.stageOnly) {
    console.log(`Staged clean extension at ${STAGE_DIR}`);
    return;
  }

  const xpiPath = path.join(DIST_DIR, xpiName);
  const zipPath = path.join(DIST_DIR, zipName);

  if (opts.signedXpi) {
    const resolved = path.resolve(opts.signedXpi);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Signed XPI not found: ${resolved}`);
    }
    if (resolved !== xpiPath) {
      fs.copyFileSync(resolved, xpiPath);
    }
  } else {
    createArchive(STAGE_DIR, xpiPath);
  }

  createArchive(STAGE_DIR, zipPath);
  const sha256 = sha256File(xpiPath);

  if (opts.updateManifest) {
    updateManifestFiles({
      version,
      addonId,
      strictMin,
      repo: state.repo,
      xpiFileName: xpiName,
      sha256,
      signed: opts.signed
    });
  }

  console.log(
    JSON.stringify(
      {
        version,
        xpiPath,
        zipPath,
        sha256,
        signed: opts.signed,
        updatedManifest: opts.updateManifest
      },
      null,
      2
    )
  );
}

main();
