import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const syncModulePath = path.join(rootDir, "scripts", "sync-static-to-public.mjs");
const { syncStaticToPublic } = await import(pathToFileURL(syncModulePath).href);

syncStaticToPublic();

const publicPricingPath = path.join(rootDir, "public", "pricing", "index.html");
const publicPricingDePath = path.join(rootDir, "public", "de", "pricing", "index.html");
const publicPricingEnPath = path.join(rootDir, "public", "en", "pricing", "index.html");
const publicDeIndexPath = path.join(rootDir, "public", "de", "index.html");

assert.equal(fs.existsSync(publicPricingPath), true, "public sync should include pricing page at root");
assert.equal(fs.existsSync(publicPricingDePath), true, "public sync should include German localized pricing page");
assert.equal(fs.existsSync(publicPricingEnPath), true, "public sync should include English localized pricing page");

const publicDeIndex = fs.readFileSync(publicDeIndexPath, "utf8");
const publicPricingDe = fs.readFileSync(publicPricingDePath, "utf8");
const publicPricingEn = fs.readFileSync(publicPricingEnPath, "utf8");

assert.match(publicDeIndex, /href="pricing\/"[^>]*>\s*Preise\s*</, "localized footer should link to pricing route");
assert.match(publicPricingDe, /<html[^>]*lang="de"/i, "public/de/pricing should declare German locale");
assert.match(publicPricingEn, /<html[^>]*lang="en"/i, "public/en/pricing should declare English locale");
assert.match(publicPricingEn, /SnappinQuiz - Pricing/, "public/en/pricing should include translated title");
assert.match(publicPricingEn, /Flexible pricing per level/, "public/en/pricing should include translated pricing heading");
assert.match(publicPricingEn, /Compare plans/, "public/en/pricing should translate the comparison section heading");
assert.match(publicPricingEn, /pricing-plan-corner-badge[^>]*>\s*Top\s*</, "public/en/pricing should expose the corner badge label");
assert.doesNotMatch(publicPricingEn, /Bestes Angebot|Angebote vergleichen|Enthalten|Nicht enthalten/, "public/en/pricing should not keep German comparison strings");
assert.doesNotMatch(publicPricingDe, /@component:footer-standard/u, "public/de/pricing should not keep unresolved component placeholders");
assert.doesNotMatch(publicPricingEn, /@component:footer-standard/u, "public/en/pricing should not keep unresolved component placeholders");

console.log("Pricing static sync regression checks passed.");
