// Walks the TailorFix prototype on a phone-sized screen and writes what the video shows:
// one picture per state, every frame of every scroll, and where each tap lands.
// Usage: node scripts/capture.mjs [base-url]   (default: the live prototype)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] || 'https://tailorfix.adas.team';
const OUT = path.resolve('public/screens');
const W = 390;
const H = 797; // a 390 x 844 phone less its 47 px status bar
const SCROLL_FRAMES = 22;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const steps = [];
let count = 0;

async function settle(ms = 700) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(ms);
}

async function shot(enter) {
  const file = `s${String(++count).padStart(3, '0')}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  steps.push({ screen: file, enter });
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

async function scrollTo(target) {
  const from = await page.evaluate(() => scrollY);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const to = Math.max(0, Math.min(max, Math.round(target)));
  if (Math.abs(to - from) < 4) return;
  const frames = [];
  for (let i = 1; i <= SCROLL_FRAMES; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), from + (to - from) * ease(i / SCROLL_FRAMES));
    const file = `s${String(++count).padStart(3, '0')}.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    frames.push(file);
  }
  steps.push({ scroll: frames });
}

// brings the element fully into view with a visible scroll, then taps it
async function tap(selector, { then = 'swap', wait = 700 } = {}) {
  const el = page.locator(selector).first();
  let box = await el.boundingBox();
  if (box.y < 110 || box.y + box.height > H - 4) {
    const y = await page.evaluate(() => scrollY);
    await scrollTo(y + box.y + box.height / 2 - H * 0.55);
    box = await el.boundingBox();
  }
  steps.push({ tap: { x: box.x, y: box.y, w: box.width, h: box.height } });
  await el.tap();
  await settle(wait);
  await shot(then);
}

await page.goto(`${BASE}/myaccount/orders?reset&nudge=strong&lang=en`);
await settle(1200);
await shot('start');
await tap('.orders-top__actions .btn--fit', { then: 'push' });
await tap('.pick-row[href="/fix/blazer"]', { then: 'push' });
await tap('.alteration:has-text("Shorten sleeves")');
await tap('.flow-footer__cta', { then: 'push' });
await tap('a[href$="/tailor"]', { then: 'push', wait: 2600 });
await tap('.place-card');
await tap('.place-card__cta', { then: 'push', wait: 900 });
await tap('.slot');
await tap('.check-row-sm .checkbox');
await tap('.book-summary .btn--primary', { then: 'push', wait: 1200 });
await tap('.wallet-btn', { wait: 900 });

fs.writeFileSync(path.join(OUT, 'flow.json'), JSON.stringify({ width: W, height: H, scale: 2, steps }, null, 1));
console.log(`${count} pictures, ${steps.filter((s) => s.tap).length} taps, ${steps.filter((s) => s.scroll).length} scrolls`);
if (errors.length) console.log('page errors:', errors);
await browser.close();
