import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const siteRoot = path.join(rootDir, "site");

function collectIndexPages(dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectIndexPages(absolutePath));
      continue;
    }

    if (entry.isFile() && entry.name === "index.html") {
      files.push(absolutePath);
    }
  }

  return files;
}

const featureLinkPattern = /data-i18n="nav\.features"|href="#features"|href="index\.html#features"/;
const pagePaths = collectIndexPages(siteRoot);

for (const absolutePath of pagePaths) {
  const relativePath = path.relative(rootDir, absolutePath).replaceAll("\\", "/");
  const html = fs.readFileSync(absolutePath, "utf8");
  const navBlocks = html.match(/<nav\b[\s\S]*?<\/nav>/g) ?? [];
  if (!navBlocks.length) continue;

  for (const navMarkup of navBlocks) {
    assert.doesNotMatch(
      navMarkup,
      featureLinkPattern,
      `${relativePath} should not expose a features link in the top navigation`
    );
  }

}

console.log("Topbar features-link regression checks passed.");
