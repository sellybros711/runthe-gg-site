/*
 * Run The Floor: the one way a check opens a browser.
 *
 *   import { launch } from './build/browser.mjs';
 *   const b = await launch();
 *
 * Playwright's own Chromium, whichever version is installed beside it. The checks used to
 * name one build by its folder, and a sandbox that moved to the next one broke ten of them
 * and let an eleventh skip its browser half and pass (2026-12-24).
 *
 * PS_CHROME names a browser to use instead (.github/workflows/qa-nightly.yml sets it). The
 * repo's own playwright is taken first, which is what CI installs, then a sandbox's global one.
 * Nothing is loaded until it is asked for, so a --quick run needs neither.
 */
import { createRequire } from 'node:module';

export function playwright() {
  try { return createRequire(import.meta.url)('playwright'); }
  catch (e) { return createRequire('/opt/node22/lib/node_modules/')('playwright'); }
}
export function launch(opts) {
  const at = process.env.PS_CHROME;
  return playwright().chromium.launch(Object.assign(at ? { executablePath: at } : {}, opts));
}
