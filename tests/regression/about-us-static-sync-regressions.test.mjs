import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const syncModulePath = path.join(rootDir, "scripts", "sync-static-to-public.mjs");
const { syncStaticToPublic } = await import(pathToFileURL(syncModulePath).href);

syncStaticToPublic();

const publicAboutUsPath = path.join(rootDir, "public", "about-us", "index.html");
const publicAboutUsDePath = path.join(rootDir, "public", "de", "about-us", "index.html");
const publicAboutUsEnPath = path.join(rootDir, "public", "en", "about-us", "index.html");
const publicDeIndexPath = path.join(rootDir, "public", "de", "index.html");

assert.equal(fs.existsSync(publicAboutUsPath), true, "public sync should include the about-us page at root");
assert.equal(fs.existsSync(publicAboutUsDePath), true, "public sync should include the German localized about-us page");
assert.equal(fs.existsSync(publicAboutUsEnPath), true, "public sync should include the English localized about-us page");

const publicDeIndex = fs.readFileSync(publicDeIndexPath, "utf8");
const publicAboutUsDe = fs.readFileSync(publicAboutUsDePath, "utf8");
const publicAboutUsEn = fs.readFileSync(publicAboutUsEnPath, "utf8");

assert.match(publicDeIndex, /href="about-us\/"[^>]*>\s*(?:Über|Ueber|Ãœber) uns\s*</, "localized footer should link to about-us");
assert.match(publicAboutUsDe, /<html[^>]*lang="de"/i, "public/de/about-us should declare German locale");
assert.match(publicAboutUsEn, /<html[^>]*lang="en"/i, "public/en/about-us should declare English locale");
assert.match(publicAboutUsEn, /About Us/, "public/en/about-us should include translated about-us copy");
assert.match(publicAboutUsEn, /About Toowoxx IT GmbH/, "public/en/about-us should include translated company context");
assert.doesNotMatch(publicAboutUsDe, /@component:footer-standard/u, "public/de/about-us should not keep unresolved component placeholders");
assert.doesNotMatch(publicAboutUsEn, /@component:footer-standard/u, "public/en/about-us should not keep unresolved component placeholders");

console.log("About-us static sync regression checks passed.");
