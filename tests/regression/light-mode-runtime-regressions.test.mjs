import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { createServerContext, withNextDevServer } from "./support/next-dev-server.mjs";

const serverContext = createServerContext();
const rootDir = process.cwd();
const syncModulePath = path.join(rootDir, "scripts", "sync-static-to-public.mjs");
const { syncStaticToPublic } = await import(pathToFileURL(syncModulePath).href);
syncStaticToPublic();

await withNextDevServer(serverContext, async ({ request }) => {
  const homePage = await request("/en");
  assert.equal(homePage.status, 200, "localized home page should render");
  const homeHtml = await homePage.text();
  assert.match(homeHtml, /href="\/src\/css\/spacing\.css"/, "home page should load shared spacing styles");
  assert.match(homeHtml, /\bbtn-neutral\b/, "home page should expose neutral button class hooks");
  assert.match(homeHtml, /\bbtn-store-badge\b/, "home page should render store badge hook classes");
  assert.match(homeHtml, /\bapp-phone-frame\b/, "home page should render a phone frame light-mode hook");
  assert.match(homeHtml, /\bapp-phone-shell\b/, "home page should render a phone shell light-mode hook");

  const businessPage = await request("/en/business");
  assert.equal(businessPage.status, 200, "localized business page should render");
  const businessHtml = await businessPage.text();
  assert.match(businessHtml, /id="contact-form"/, "business page should expose a stable contact form selector");
  assert.match(businessHtml, /href="\/src\/css\/spacing\.css"/, "business page should load shared spacing styles for theme contracts");

  const spacingCssResponse = await request("/src/css/spacing.css");
  assert.equal(spacingCssResponse.status, 200, "shared spacing stylesheet should be publicly served");
  const spacingCss = await spacingCssResponse.text();
  assert.match(spacingCss, /\.dark section\.bg-cyber-darker,[\s\S]*background-color:\s*transparent\s*!important;/, "runtime stylesheet should harmonize dark section backgrounds");
  assert.match(spacingCss, /\.dark section\.border-y\.border-white\\\/10,[\s\S]*border-color:\s*transparent\s*!important;/, "runtime stylesheet should suppress dark section seam borders");
  assert.match(spacingCss, /\.dark \.bg-grid,[\s\S]*background-image:\s*none\s*!important;/, "runtime stylesheet should remove tiled grid in dark mode");
  assert.match(spacingCss, /\.dark \.scanline,[\s\S]*display:\s*none\s*!important;/, "runtime stylesheet should hide dark-mode scanline overlays");
  assert.match(spacingCss, /\.light section\.bg-cyber-darker,[\s\S]*background-color:\s*transparent\s*!important;/, "runtime stylesheet should harmonize light section backgrounds");
  assert.match(spacingCss, /\.light section\.border-y\.border-white\\\/10,[\s\S]*border-color:\s*transparent\s*!important;/, "runtime stylesheet should suppress light section seam borders");
  assert.match(spacingCss, /\.light \.bg-grid,[\s\S]*background-image:\s*none\s*!important;/, "runtime stylesheet should remove tiled grid in light mode");
  assert.match(spacingCss, /\.light \.scanline,[\s\S]*display:\s*none\s*!important;/, "runtime stylesheet should hide scanline in light mode");
  assert.match(spacingCss, /\.light \.btn-neutral:focus-visible,[\s\S]*outline:/, "runtime stylesheet should expose neutral control focus rings");
  assert.match(spacingCss, /\.btn-neutral\.btn-pixel:active[\s\S]*brightness/, "runtime stylesheet should expose active touch feedback for neutral pixel buttons");
  assert.match(spacingCss, /\.btn-store-badge:focus-visible[\s\S]*outline:/, "runtime stylesheet should expose keyboard focus styles for store badges");
  assert.match(spacingCss, /\.btn-store-badge:hover[\s\S]*opacity:\s*0\.96/, "runtime stylesheet should expose subtle hover affordance for store badges");
  assert.match(spacingCss, /\.btn-store-badge:active[\s\S]*opacity:\s*0\.92/, "runtime stylesheet should expose subtle active affordance for store badges");
  assert.match(spacingCss, /\[data-contact-status\]\[data-state="error"\][\s\S]*color:/, "runtime stylesheet should expose error-state styling for contact status");
  assert.match(spacingCss, /\[data-contact-status\]\[data-state="success"\][\s\S]*color:/, "runtime stylesheet should expose success-state styling for contact status");
  assert.match(spacingCss, /\[data-contact-status\]\[data-state="loading"\][\s\S]*color:/, "runtime stylesheet should expose loading-state styling for contact status");
  assert.match(spacingCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.btn-store-badge/, "runtime stylesheet should include reduced-motion safeguards for store badges");
  assert.match(spacingCss, /\.light #contact-form input::placeholder,[\s\S]*#64748b/, "runtime stylesheet should expose readable light-mode placeholder color for business form fields");
});

console.log("Light-mode runtime regression checks passed.");
