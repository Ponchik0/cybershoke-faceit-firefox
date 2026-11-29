import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { applyFirefoxPatch } from "./apply-firefox-patch.mjs";

const ROOT = process.cwd();
const STATE_PATH = path.join(ROOT, "cws-state.json");

const PRESERVE_ROOT_ENTRIES = new Set([
  ".git",
  ".github",
  ".gitignore",
  "README.md",
  "README_RU.txt",
  "CHANGELOG.md",
  "update.cmd",
  "cws-state.json",
  "dist",
  "firefox",
  "node_modules",
  "package.json",
  "package-lock.json",
  "scripts",
  "updates.json",
  "wallpapers.json"
]);

function parseArgs(argv) {
  const args = new Set(argv.slice(2));
  return {
    force: args.has("--force"),
    checkOnly: args.has("--check-only")
  };
}

function compareVersions(a, b) {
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

function writeGithubOutput(values) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;
  const lines = Object.entries(values).map(([k, v]) => `${k}=${v}`);
  fs.appendFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
}

async function fetchCwsUpdateMetadata(extensionId) {
  const url =
    `https://clients2.google.com/service/update2/crx` +
    `?response=updatecheck&prodversion=132.0.0.0&acceptformat=crx3` +
    `&x=id%3D${encodeURIComponent(extensionId)}%26uc`;

  const res = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0" }
  });
  if (!res.ok) {
    throw new Error(`Chrome update2 API returned HTTP ${res.status}`);
  }
  const xml = await res.text();
  const updateTagMatch = xml.match(/<updatecheck\b[^>]*>/);
  if (!updateTagMatch) {
    throw new Error(`No <updatecheck> tag in update2 XML response: ${xml.slice(0, 300)}`);
  }
  const updateTag = updateTagMatch[0];
  const codebaseMatch = updateTag.match(/\bcodebase="([^"]+)"/);
  const versionMatch = updateTag.match(/\bversion="([^"]+)"/);
  const hashMatch = updateTag.match(/\bhash_sha256="([^"]+)"/);
  if (!codebaseMatch || !versionMatch) {
    throw new Error(`Unexpected <updatecheck> attributes: ${updateTag}`);
  }
  return {
    version: versionMatch[1],
    codebase: codebaseMatch[1].replace(/&amp;/g, "&"),
    sha256: hashMatch?.[1] || null
  };
}

function extractZipFromCrx(crxBuffer) {
  const magic = crxBuffer.subarray(0, 4).toString("ascii");
  if (magic !== "Cr24") {
    throw new Error(`Invalid CRX magic header: ${magic}`);
  }
  const formatVersion = crxBuffer.readUInt32LE(4);
  let zipOffset = 0;
  if (formatVersion === 3) {
    const headerSize = crxBuffer.readUInt32LE(8);
    zipOffset = 12 + headerSize;
  } else if (formatVersion === 2) {
    const pubKeyLen = crxBuffer.readUInt32LE(8);
    const sigLen = crxBuffer.readUInt32LE(12);
    zipOffset = 16 + pubKeyLen + sigLen;
  } else {
    throw new Error(`Unsupported CRX format version: ${formatVersion}`);
  }

  const zipBuf = crxBuffer.subarray(zipOffset);
  if (zipBuf.subarray(0, 2).toString("ascii") !== "PK") {
    throw new Error("Could not locate ZIP payload inside CRX");
  }
  return zipBuf;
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
  throw new Error("Python 3 is required to unpack ZIP archives cleanly");
}

function extractZipToDir(zipPath, targetDir) {
  const py = findPythonExecutable();
  const pyScript = [
    "import sys, zipfile",
    "with zipfile.ZipFile(sys.argv[1], 'r') as zf:",
    "    zf.extractall(sys.argv[2])"
  ].join("\n");
  execFileSync(py, ["-c", pyScript, zipPath, targetDir], { stdio: "inherit" });
}

function cleanOldUpstreamEntries() {
  for (const entry of fs.readdirSync(ROOT)) {
    if (PRESERVE_ROOT_ENTRIES.has(entry)) continue;
    fs.rmSync(path.join(ROOT, entry), { recursive: true, force: true });
  }
}

async function main() {
  const { force, checkOnly } = parseArgs(process.argv);
  const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  const cws = await fetchCwsUpdateMetadata(state.cwsExtensionId);

  const cmp = compareVersions(state.upstreamVersion, cws.version);
  console.log(`Local CWS version: ${state.upstreamVersion} | Remote CWS version: ${cws.version}`);

  if (cmp >= 0 && !force) {
    console.log("Already up to date with Chrome Web Store.");
    writeGithubOutput({
      updated: "false",
      old_version: state.version,
      new_version: state.version,
      upstream_version: cws.version
    });
    return;
  }

  if (checkOnly) {
    writeGithubOutput({
      updated: "true",
      old_version: state.version,
      new_version: cws.version,
      upstream_version: cws.version
    });
    return;
  }

  console.log(`Downloading CRX ${cws.version} from Chrome Web Store...`);
  const res = await fetch(cws.codebase, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!res.ok) {
    throw new Error(`Failed to download CRX: HTTP ${res.status}`);
  }
  const crxBuffer = Buffer.from(await res.arrayBuffer());
  const zipBuffer = extractZipFromCrx(crxBuffer);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "csx-cws-"));
  const tmpZip = path.join(tmpDir, "upstream.zip");
  const tmpExtract = path.join(tmpDir, "unpacked");
  fs.mkdirSync(tmpExtract, { recursive: true });
  fs.writeFileSync(tmpZip, zipBuffer);
  extractZipToDir(tmpZip, tmpExtract);

  cleanOldUpstreamEntries();

  for (const entry of fs.readdirSync(tmpExtract)) {
    if (PRESERVE_ROOT_ENTRIES.has(entry) || entry === "_metadata") continue;
    fs.cpSync(path.join(tmpExtract, entry), path.join(ROOT, entry), { recursive: true });
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });

  const oldVersion = state.version;
  state.upstreamVersion = cws.version;
  if (cmp < 0) {
    state.portBaseVersion = null;
    if (compareVersions(cws.version, oldVersion) > 0) {
      state.ffRevision = 0;
      state.version = cws.version;
    } else {
      const nextRev =
        compareVersions(cws.version, oldVersion) === 0
          ? 1
          : Math.max(1, Number(state.ffRevision || 0) + 1);
      state.ffRevision = nextRev;
      state.version = `${cws.version}.${nextRev}`;
    }
  } else {
    state.version =
      state.portBaseVersion && compareVersions(state.portBaseVersion, cws.version) > 0
        ? state.ffRevision > 0
          ? `${state.portBaseVersion}.${state.ffRevision}`
          : state.portBaseVersion
        : state.ffRevision > 0
          ? `${cws.version}.${state.ffRevision}`
          : cws.version;
  }
  state.signed = false;
  state.lastSyncedAt = new Date().toISOString();
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");

  applyFirefoxPatch();

  writeGithubOutput({
    updated: "true",
    old_version: oldVersion,
    new_version: state.version,
    upstream_version: cws.version
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
