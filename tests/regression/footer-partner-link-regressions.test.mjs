import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const footerPath = path.join(rootDir, "site", "components", "footer-standard.html");
const cancellationPolicyPagePath = path.join(rootDir, "site", "widerrufsbelehrung", "index.html");
const termsPagePath = path.join(rootDir, "site", "agb", "index.html");
const footerHtml = fs.readFileSync(footerPath, "utf8");
const cancellationPolicyPageHtml = fs.readFileSync(cancellationPolicyPagePath, "utf8");
const termsPageHtml = fs.readFileSync(termsPagePath, "utf8");

assert.match(footerHtml, /<span>\s*Ihr Partner:\s*<\/span>/, "footer should render a non-clickable partner prefix");
assert.match(footerHtml, /<a[^>]*href="https:\/\/toowoxx\.de\/"[^>]*>\s*toowoxx\.de\s*<\/a>/, "footer should keep toowoxx.de as clickable link text");
assert.doesNotMatch(footerHtml, /<a[^>]*>\s*Ihr Partner:\s*toowoxx\.de\s*<\/a>/, "footer should not make prefix and link text clickable together");
assert.match(footerHtml, /<a[^>]*href="widerrufsbelehrung\/"[^>]*>\s*Widerrufsbelehrung\s*<\/a>/, "footer should include cancellation policy link");
assert.match(footerHtml, /<a[^>]*href="agb\/"[^>]*>\s*AGB\s*<\/a>/, "footer should include AGB link");
assert.match(
  cancellationPolicyPageHtml,
  /class="nav-link-fixed rounded-sm text-gray-300 hover:text-primary-400 transition-colors text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"/,
  "cancellation policy page should apply accessible desktop nav focus styles"
);
assert.match(
  termsPageHtml,
  /class="nav-link-fixed rounded-sm text-gray-300 hover:text-primary-400 transition-colors text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"/,
  "AGB page should apply accessible desktop nav focus styles"
);
assert.match(
  cancellationPolicyPageHtml,
  /id="mobile-menu-btn"[^>]*aria-controls="mobile-menu"[^>]*aria-expanded="false"/,
  "cancellation policy mobile menu button should expose aria controls and state"
);
assert.match(
  termsPageHtml,
  /id="mobile-menu-btn"[^>]*aria-controls="mobile-menu"[^>]*aria-expanded="false"/,
  "AGB mobile menu button should expose aria controls and state"
);
assert.match(
  cancellationPolicyPageHtml,
  /class="flex min-h-11 items-center rounded-sm text-gray-300 hover:text-primary-400 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"/,
  "cancellation policy mobile nav links should keep minimum touch target and focus styles"
);
assert.match(
  termsPageHtml,
  /class="flex min-h-11 items-center rounded-sm text-gray-300 hover:text-primary-400 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"/,
  "AGB mobile nav links should keep minimum touch target and focus styles"
);

console.log("Footer partner-link regression checks passed.");
