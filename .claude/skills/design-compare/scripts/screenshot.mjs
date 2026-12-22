#!/usr/bin/env node
// design-compare screenshot helper.
// Captures a route at the Vibe Index viewport matrix (390 primary / 768 / 1280)
// into full-page PNGs for visual comparison against a reference image.
//
// Usage:
//   node screenshot.mjs [url] [outDir] [widths]
//   node screenshot.mjs http://localhost:3000/ .design-compare 390,768,1280
//
// On WSL the repo uses an LD_LIBRARY_PATH shim for Playwright's browser libs.
// If this errors on a missing shared library, prefix the command with the same
// LD_LIBRARY_PATH the project uses for `npx playwright`, or capture via the
// Playwright MCP browser tools instead.

import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const url = process.argv[2] || "http://localhost:3000/";
const outDir = process.argv[3] || ".design-compare";
const widths = (process.argv[4] || "390,768,1280")
  .split(",")
  .map((w) => parseInt(w.trim(), 10))
  .filter((w) => Number.isFinite(w) && w > 0);

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
try {
  for (const width of widths) {
    const isMobile = width <= 430; // 390 primary target behaves as a phone
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      deviceScaleFactor: 2,
      ...(isMobile ? { isMobile: true, hasTouch: true } : {}),
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
    // Let fonts (Cormorant/DM Sans) and lazy images settle before capture.
    await page.waitForTimeout(600);
    const file = `${outDir}/${width}px.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(`saved ${file}`);
    await context.close();
  }
} finally {
  await browser.close();
}
