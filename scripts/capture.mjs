// Review media for the site: screenshots at 1440×900 and 390×844 (viewport, full page and
// reduced motion), plus short motion videos recorded with Playwright (video size equal to
// the viewport) and converted to mp4 with ffmpeg. Run `npm run build` first.
//
//   npm run capture                 everything, into review-media/
//   npm run capture -- --no-video   screenshots only
//   npm run capture -- --social     only regenerate public/og.png and public/apple-touch-icon.png
import { chromium } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'review-media');
const args = new Set(process.argv.slice(2));
const PORT = 4321;
const url = `http://127.0.0.1:${PORT}/`;

const profiles = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

const isUp = async () => {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
};

// Astro runs one preview server per project, so reuse one that is already running.
const server = (await isUp())
  ? null
  : spawn('npx', ['astro', 'preview', '--port', String(PORT), '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
const stopServer = () => server?.kill();
process.on('exit', stopServer);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    if (await isUp()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`preview server did not start on ${url}`);
}

const ready = async (page) => {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-board="ready"]', { timeout: 20_000 });
};

/** A scripted visit for the motion videos: every miniature, then the poster. About 30 s. */
async function tour(page, mobile) {
  const wait = (ms) => page.waitForTimeout(ms);
  const scrollTo = (selector, offset) =>
    page.evaluate(([sel, off]) => {
      const el = document.querySelector(sel);
      if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - off, behavior: 'smooth' });
    }, [selector, offset]);
  const choose = async (id) => {
    await scrollTo('.b-table', mobile ? 8 : 90);
    await wait(700);
    await page.click(`.dep[data-id="${id}"]`);
    await wait(2500);
  };

  // 1. The first ticket is printed on load: tear a page off the calendar.
  await scrollTo('#t-daily-brain-brief .mini', mobile ? 90 : 170);
  await wait(900);
  await page.click('#t-daily-brain-brief [data-act="tear"]');
  await wait(1500);

  // 2. Portfolio Viewer: its home page leads. Zoom into its parts, scroll the window, then see the phone version.
  await choose('portfolio-viewer');
  await scrollTo('#t-portfolio-viewer .mini', mobile ? 60 : 150);
  await wait(1400);
  const pv = (selector) => page.locator(`#t-portfolio-viewer ${selector}`);
  if (mobile) {
    await wait(1000);
    await pv('[data-show="desktop"]').click();
    await wait(1000);
    await pv('[data-zoom="allocation"]').click();
    await wait(1400);
    await pv('[data-zoom="page"]').click();
    await wait(1000);
    await pv('[data-show="phone"]').click();
    await wait(1000);
  } else {
    await pv('.pvw-scroll').hover();
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(0, 110);
      await wait(240);
    }
    await wait(500);
    for (const part of ['net-worth', 'allocation', 'return']) {
      await pv(`[data-zoom="${part}"]`).click();
      await wait(1400);
    }
    await pv('[data-zoom="page"]').click();
    await wait(1000);
    await pv('[data-show="phone"]').click();
    await wait(1500);
    await pv('[data-show="desktop"]').click();
    await wait(600);
  }

  // 3. Zilele prietenilor: blow out the candles.
  await choose('zilele-prietenilor');
  await scrollTo('#t-zilele-prietenilor .mini', mobile ? 60 : 200);
  await wait(800);
  await page.click('#t-zilele-prietenilor [data-act="blow"]');
  await wait(2400);

  // 4. Own the House: flip between the two screens.
  await choose('own-the-house');
  await scrollTo('#t-own-the-house .mini', mobile ? 60 : 200);
  await wait(1000);
  await page.click('#t-own-the-house [data-act="flip"]');
  await wait(1600);

  // 5. The yellow poster: follow two lines on the map, then the experience timeline.
  await scrollTo('.p-lines .map', mobile ? 120 : 160);
  await wait(1100);
  const layout = mobile ? 'phone' : 'wide';
  for (const line of ['dotnet', 'azure']) {
    const label = page.locator(`.tmap[data-layout="${layout}"] .ln[data-line="${line}"] .lbl`);
    if (mobile) await label.tap();
    else await label.hover();
    await wait(1300);
  }
  if (mobile) await page.locator('.tmap[data-layout="phone"] .ln[data-line="azure"] .lbl').tap();
  else await page.mouse.move(10, 10);
  await wait(500);
  await scrollTo('.p-work', mobile ? 20 : 40);
  await wait(1600);
}

async function screenshots(browser, errors) {
  for (const [name, opts] of Object.entries(profiles)) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${name}] console: ${m.text()}`); });
    await ready(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(out, `${name}.png`) });
    await page.screenshot({ path: join(out, `${name}-full.png`), fullPage: true });
    for (const id of ['portfolio-viewer', 'zilele-prietenilor', 'own-the-house']) {
      await page.click(`.dep[data-id="${id}"]`);
      await page.waitForTimeout(3200);
      await page.locator(`#t-${id}`).screenshot({ path: join(out, `${name}-ticket-${id}.png`) });
      if (id === 'portfolio-viewer') {
        // The other states of the home page: the other version, and a zoomed part of the desktop page.
        const pv = (selector) => page.locator(`#t-portfolio-viewer ${selector}`);
        if (name === 'phone') {
          await pv('[data-show="desktop"]').click();
          await page.waitForTimeout(900);
          await pv('.pvw').screenshot({ path: join(out, 'phone-portfolio-desktop-version.png') });
        }
        await pv('[data-zoom="allocation"]').click();
        await page.waitForTimeout(900);
        await pv('.pvw').screenshot({ path: join(out, `${name}-portfolio-zoomed.png`) });
        await pv('[data-zoom="page"]').click();
        if (name === 'desktop') {
          await pv('[data-show="phone"]').click();
          await page.waitForTimeout(900);
          await pv('.pvw').screenshot({ path: join(out, 'desktop-portfolio-phone-version.png') });
        }
      }
    }
    await page.locator('.p-lines').screenshot({ path: join(out, `${name}-skills-map.png`) });
    await page.locator('.p-work').screenshot({ path: join(out, `${name}-experience.png`) });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) errors.push(`[${name}] horizontal overflow ${overflow}px`);
    await ctx.close();

    const rctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' });
    const rpage = await rctx.newPage();
    rpage.on('pageerror', (e) => errors.push(`[${name} reduced] ${e.message}`));
    await ready(rpage);
    await rpage.screenshot({ path: join(out, `${name}-reduced.png`) });
    await rctx.close();
    console.log(`screenshots: ${name}`);
  }
}

async function videos(browser, errors) {
  for (const [name, opts] of Object.entries(profiles)) {
    const dir = join(out, `.video-${name}`);
    rmSync(dir, { recursive: true, force: true });
    const ctx = await browser.newContext({ ...opts, recordVideo: { dir, size: opts.viewport } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[${name} video] ${e.message}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('html[data-board="ready"]', { timeout: 20_000 });
    await page.waitForTimeout(1200);
    await tour(page, name === 'phone');
    await page.waitForTimeout(600);
    await ctx.close();
    const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
    const mp4 = join(out, `motion-${name}.mp4`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(dir, webm), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'medium', '-movflags', '+faststart', '-an', mp4]);
    rmSync(dir, { recursive: true, force: true });
    console.log(`video: ${mp4}`);
  }
}

/** The link preview (1200×630) and the home-screen icon, committed in public/. */
async function social(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await ready(page);
  await page.addStyleTag({ content: '.intro, .bay, .poster-frame, .lip-hint { display: none !important; } main { padding-top: 64px; } .b-ctrl { visibility: hidden; }' });
  await page.evaluate(() => {
    // A fixed, friendly time instead of whenever this runs.
    document.querySelectorAll('[data-seg="clock"] .cell').forEach((cell, i) => {
      cell.querySelectorAll('.t b, .b b').forEach((b) => { b.textContent = '08:30'[i]; });
    });
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(root, 'public', 'og.png') });
  await ctx.close();
  await sharp(readFileSync(join(root, 'public', 'favicon.svg')), { density: 600 }).resize(180, 180).png().toFile(join(root, 'public', 'apple-touch-icon.png'));
  console.log('social: public/og.png, public/apple-touch-icon.png');
}

mkdirSync(out, { recursive: true });
await waitForServer();
const browser = await chromium.launch();
const errors = [];
try {
  if (args.has('--social')) {
    await social(browser);
  } else {
    await screenshots(browser, errors);
    if (!args.has('--no-video')) await videos(browser, errors);
  }
} finally {
  await browser.close();
  stopServer();
}
console.log(errors.length ? `ISSUES:\n${errors.join('\n')}` : 'No page errors, no horizontal overflow.');
if (!args.has('--social')) console.log(`Saved to ${out}`);
