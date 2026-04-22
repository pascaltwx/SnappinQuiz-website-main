import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const siteDir = path.join(rootDir, "site");

const disallowedPatterns = [
  /\bfuer\b/giu,
  /\bueber[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bhaeu[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bzurueck[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\boeffn[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bmenue\b/giu,
  /\bgueltig[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bverfueg[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bausfuell[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bpruef[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bgeoeffn[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bvorausgefuell[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bkuenft[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bbestaetig[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bueben\b/giu,
  /\bpasswoer[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bfaelsch[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bbuero\b/giu,
  /\bfrueh[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bschuetz[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bveraend[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\berklaer[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bunterstuetz[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
  /\bschaetz[a-z\u00E4\u00F6\u00FC\u00DF]*\b/giu,
];

const mojibakePatterns = [
  /\u00C3(?:\u00BC|\u009C|\u00B6|\u0096|\u00A4|\u0084|\u009F|\u0153|\u0178|\u201E)/gu,
  /\u00E2\u20AC\u00A2/gu,
];

function listFilesRecursive(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursive(absolutePath));
      continue;
    }
    if (absolutePath.endsWith(".html") || absolutePath.endsWith(".js")) {
      files.push(absolutePath);
    }
  }

  return files;
}

const filesToCheck = listFilesRecursive(siteDir);
const findings = [];

for (const filePath of filesToCheck) {
  const raw = fs.readFileSync(filePath);
  const source = raw.toString("utf8");
  const utf8Roundtrip = Buffer.from(source, "utf8");
  if (source.includes("\uFFFD") || !utf8Roundtrip.equals(raw)) {
    findings.push(`${path.relative(rootDir, filePath)} => "Invalid UTF-8 encoding detected"`);
  }

  for (const pattern of mojibakePatterns) {
    const matches = source.match(pattern) || [];
    for (const match of matches) {
      findings.push(`${path.relative(rootDir, filePath)} => "Mojibake sequence detected: ${match}"`);
    }
  }

  for (const pattern of disallowedPatterns) {
    const matches = source.match(pattern) || [];
    for (const match of matches) {
      findings.push(`${path.relative(rootDir, filePath)} => "${match}"`);
    }
  }
}

assert.equal(
  findings.length,
  0,
  `Found transliterated German placeholders that should be umlauts:\n${findings.slice(0, 40).join("\n")}`
);

console.log("German special-character regression checks passed.");
