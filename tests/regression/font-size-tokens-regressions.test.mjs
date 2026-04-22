import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const siteDir = path.join(rootDir, "site");
const spacingCssPath = path.join(siteDir, "src", "css", "spacing.css");
const spacingCss = fs.readFileSync(spacingCssPath, "utf8");
const fontSizeTokensScriptPath = path.join(siteDir, "src", "js", "tailwind-font-size-tokens.js");
const fontSizeTokensScript = fs.readFileSync(fontSizeTokensScriptPath, "utf8");

const expectedFontSizeTokens = [
  "--font-size-label-micro: 0.5rem;",
  "--font-size-label-caption: 0.625rem;",
  "--font-size-xs: 0.75rem;",
  "--font-size-sm: 0.875rem;",
  "--font-size-base: 1rem;",
  "--font-size-lg: 1.125rem;",
  "--font-size-xl: 1.25rem;",
  "--font-size-2xl: 1.5rem;",
  "--font-size-3xl: 1.875rem;",
  "--font-size-4xl: 2.25rem;",
  "--font-size-5xl: 3rem;",
  "--font-size-6xl: 3.75rem;",
  "--font-size-7xl: 4.5rem;",
  "--font-size-8xl: 6rem;",
];

for (const tokenDefinition of expectedFontSizeTokens) {
  assert.match(
    spacingCss,
    new RegExp(tokenDefinition.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    `spacing token missing: ${tokenDefinition}`
  );
}

assert.match(
  fontSizeTokensScript,
  /window\.SNAPPINQUIZ_FONT_SIZE_TOKENS\s*=\s*\{/,
  "shared tailwind font-size token map should be defined in site/src/js/tailwind-font-size-tokens.js"
);
assert.match(
  fontSizeTokensScript,
  /micro:\s*"var\(--font-size-label-micro,\s*0\.5rem\)"/,
  "shared font-size token map should define micro with fallback"
);
assert.match(
  fontSizeTokensScript,
  /caption:\s*"var\(--font-size-label-caption,\s*0\.625rem\)"/,
  "shared font-size token map should define caption with fallback"
);
assert.match(
  fontSizeTokensScript,
  /"6xl":\s*\["var\(--font-size-6xl,\s*3\.75rem\)"/,
  "shared font-size token map should define 6xl with fallback"
);

function walkFiles(dirPath, matchExts, files = []) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const absolutePath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkFiles(absolutePath, matchExts, files);
      continue;
    }
    if (entry.isFile() && matchExts.has(path.extname(entry.name))) {
      files.push(absolutePath);
    }
  }
  return files;
}

const htmlFiles = walkFiles(siteDir, new Set([".html"]));

for (const htmlPath of htmlFiles) {
  const html = fs.readFileSync(htmlPath, "utf8");
  if (!/tailwind\.config/.test(html)) {
    continue;
  }

  assert.match(html, /<link rel="stylesheet" href="src\/css\/spacing\.css">/, `${htmlPath} should load shared spacing/font tokens`);
  assert.match(
    html,
    /<script src="src\/js\/tailwind-font-size-tokens\.js"><\/script>/,
    `${htmlPath} should load shared tailwind font-size token script`
  );
  assert.match(
    html,
    /fontSize:\s*window\.SNAPPINQUIZ_FONT_SIZE_TOKENS/,
    `${htmlPath} should reference shared tailwind font-size token map`
  );
  assert.doesNotMatch(
    html,
    /fontSize\s*:\s*\{[\s\S]*micro:|fontSize\s*:\s*\{[\s\S]*caption:/,
    `${htmlPath} should not duplicate inline micro/caption font-size mappings`
  );
}

const siteTextFiles = walkFiles(siteDir, new Set([".html", ".js"]));
for (const filePath of siteTextFiles) {
  const fileContents = fs.readFileSync(filePath, "utf8");
  assert.doesNotMatch(
    fileContents,
    /text-\[(?:8|10)px\]/,
    `${filePath} should use named font-size utilities instead of arbitrary pixel values`
  );
}

console.log("Font-size token regression checks passed.");
