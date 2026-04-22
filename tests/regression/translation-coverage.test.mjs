import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const siteDir = path.join(rootDir, "site");
const dictionaryPath = path.join(rootDir, "app/[lang]/dictionaries/en.json");
const englishDictionary = JSON.parse(fs.readFileSync(dictionaryPath, "utf8"));
const phrases = englishDictionary?.phrases || {};

const germanSignalPattern =
  /\b(?:der|die|das|und|oder|nicht|mit|fuer|ueber|koennen|muessen|sie|ihr|ihre|wir|ist|sind|den|dem|des|ein|eine|einer|einem|zu|im|auf|von|auch|noch|mehr|heute|unternehmen|schulung|sicherheit|kurse|lernen|datenschutz|dsgvo|gmbh|leiterin)\b/iu;

function walkHtmlFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(absolutePath, files);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(absolutePath);
    }
  }
  return files;
}

function normalizeTranslationLookupKey(value) {
  return (value || "")
    .replace(/\u00a0/g, " ")
    .replace(/\u00e2\u20ac\u00a2/g, "\u2022")
    .replace(/\u00c3\u00a4/g, "\u00e4")
    .replace(/\u00c3\u00b6/g, "\u00f6")
    .replace(/\u00c3\u00bc/g, "\u00fc")
    .replace(/\u00c3\u201e/g, "\u00c4")
    .replace(/\u00c3\u2013/g, "\u00d6")
    .replace(/\u00c3\u0153/g, "\u00dc")
    .replace(/\u00c3\u0178/g, "\u00df")
    .replace(/\u00c2\u00a9/g, "\u00a9")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\u00e4/g, "ae")
    .replace(/\u00f6/g, "oe")
    .replace(/\u00fc/g, "ue")
    .replace(/\u00df/g, "ss");
}

function isDynamicallyTranslated(value) {
  return (
    /^(\d+(?:[.,]\d+)?k?)\s+teilnehmer$/iu.test(value) ||
    /^(\d+)\s+lektionen$/iu.test(value) ||
    /^(\d+)\s+min\s+lesezeit$/iu.test(value) ||
    /^(\d+)\s+min$/iu.test(value) ||
    /^(\d+(?:[.,]\d+)?)\s+sterne$/iu.test(value) ||
    /^schritt\s+(\d+)$/iu.test(value)
  );
}

function collectTranslatableValues(html) {
  const sanitized = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ");
  const values = [];

  for (const match of sanitized.matchAll(/>([^<>]+)</g)) {
    values.push(match[1]);
  }

  for (const match of sanitized.matchAll(/(placeholder|title|aria-label|content)=(["'])([^"']*)\2/gi)) {
    values.push(match[3]);
  }

  return values;
}

function shouldCheckValue(rawValue) {
  const value = rawValue.replace(/\s+/g, " ").trim();
  if (!value) {
    return false;
  }
  if (value.startsWith("@component:")) {
    return false;
  }
  if (!/[A-Za-z\u00c0-\u017f]/u.test(value)) {
    return false;
  }
  return true;
}

function hasGermanSignal(rawValue, normalizedValue) {
  return /[\u00e4\u00f6\u00fc\u00df]/iu.test(rawValue) || germanSignalPattern.test(normalizedValue);
}

const missingByKey = new Map();
const htmlFiles = walkHtmlFiles(siteDir);

for (const filePath of htmlFiles) {
  const html = fs.readFileSync(filePath, "utf8");
  const values = collectTranslatableValues(html);

  for (const rawValue of values) {
    if (!shouldCheckValue(rawValue)) {
      continue;
    }

    const value = rawValue.replace(/\s+/g, " ").trim();
    if (isDynamicallyTranslated(value)) {
      continue;
    }

    const normalized = normalizeTranslationLookupKey(value);
    if (!normalized || phrases[normalized]) {
      continue;
    }

    if (!hasGermanSignal(value, normalized)) {
      continue;
    }

    const relPath = path.relative(rootDir, filePath).replace(/\\/g, "/");
    const existing = missingByKey.get(normalized) || { value, files: new Set() };
    existing.files.add(relPath);
    missingByKey.set(normalized, existing);
  }
}

if (missingByKey.size > 0) {
  const details = Array.from(missingByKey.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([normalized, issue]) => {
      const fileList = Array.from(issue.files).sort().join(", ");
      return `- key: "${normalized}" | text: "${issue.value}" | files: ${fileList}`;
    });

  assert.fail(
    `Missing English dictionary entries for German source text (${missingByKey.size}).\n${details.join("\n")}\n` +
      "Add missing keys to app/[lang]/dictionaries/en.json."
  );
}

console.log("Translation coverage checks passed.");
