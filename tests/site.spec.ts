import { test, expect, type Page } from '@playwright/test';

const TICKETS = ['daily-brain-brief', 'portfolio-viewer', 'zilele-prietenilor', 'own-the-house'];

/** The board finishes its load flip and prints the first ticket. */
const ready = async (page: Page, path = '/') => {
  await page.goto(path);
  await page.waitForSelector('html[data-board="ready"]');
};

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('loads and runs every miniature without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await ready(page);
  await expect(page.locator('#t-daily-brain-brief')).toBeVisible();
  for (const id of TICKETS) {
    await page.locator(`.dep[data-id="${id}"]`).click();
    await expect(page.locator(`#t-${id}`)).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('has no horizontal overflow, with any ticket printed', async ({ page }, testInfo) => {
  const height = page.viewportSize()?.height ?? 844;
  const widths = testInfo.project.name === 'phone' ? [390, 360] : [1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height });
    await ready(page);
    expect(await overflow(page), `at ${width}px`).toBeLessThanOrEqual(0);
    for (const id of TICKETS) {
      await page.locator(`.dep[data-id="${id}"]`).click();
      await expect(page.locator(`#t-${id}`)).toBeVisible();
      expect(await overflow(page), `at ${width}px with ${id}`).toBeLessThanOrEqual(0);
    }
  }
});

test('departure rows print their tickets from the keyboard', async ({ page }) => {
  await ready(page);
  const rows = page.locator('.dep');
  await expect(rows).toHaveCount(TICKETS.length);
  await page.locator('#flap-sound').focus();
  for (const [i, id] of TICKETS.entries()) {
    await page.keyboard.press('Tab');
    await expect(rows.nth(i)).toBeFocused();
    await page.keyboard.press(i % 2 ? 'Space' : 'Enter');
    await expect(page.locator(`#t-${id}`)).toBeVisible();
    await expect(rows.nth(i)).toHaveAttribute('aria-current', 'true');
    for (const other of TICKETS.filter((t) => t !== id)) await expect(page.locator(`#t-${other}`)).toBeHidden();
  }
});

test('a deep link prints its ticket', async ({ page }) => {
  await ready(page, '/#own-the-house');
  await expect(page.locator('#t-own-the-house')).toBeVisible();
  await expect(page.locator('#t-daily-brain-brief')).toBeHidden();
});

test('a project stop on the line map prints its ticket', async ({ page }) => {
  await ready(page);
  await page.locator('.tmap:visible .st[data-st="portfolio-viewer"] .st-mark').click();
  await expect(page.locator('#t-portfolio-viewer')).toBeVisible();
  await expect(page.locator('#tt-portfolio-viewer')).toBeFocused();
});

test('Portfolio Viewer leads with its home page, to scroll, zoom and see on a phone', async ({ page }, testInfo) => {
  await ready(page);
  await page.locator('.dep[data-id="portfolio-viewer"]').click();
  const ticket = page.locator('#t-portfolio-viewer');
  const desk = ticket.locator('.pvw-desk');
  const phone = ticket.locator('.pvw-phone');
  const scroller = ticket.locator('.pvw-scroll');

  // Narrow screens start on the phone version; wide ones on the desktop page.
  if (testInfo.project.name === 'phone') {
    await expect(phone).toBeVisible();
    await expect(desk).toBeHidden();
    await ticket.getByRole('button', { name: 'Desktop', exact: true }).click();
  }
  await expect(desk).toBeVisible();
  await expect(phone).toBeHidden();
  await expect(ticket.getByRole('region', { name: /home page/ })).toBeVisible();

  // The window scrolls from the keyboard.
  await scroller.focus();
  await page.keyboard.press('PageDown');
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  // Zooming into a part makes the page bigger than the window, then "Whole page" fits it again.
  const zoomed = () => scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
  await ticket.getByRole('button', { name: 'Allocation' }).click();
  await expect(ticket.getByRole('button', { name: 'Allocation' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(zoomed).toBeGreaterThan(0);
  await ticket.getByRole('button', { name: 'Whole page' }).click();
  await expect.poll(zoomed).toBeLessThanOrEqual(0);

  await ticket.getByRole('button', { name: 'Phone', exact: true }).click();
  await expect(phone).toBeVisible();
  await expect(desk).toBeHidden();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the finished board and the first ticket straight away', async ({ page }) => {
    await ready(page);
    await expect(page.locator('html')).not.toHaveClass(/flip-pending/);
    await expect(page.locator('[data-seg="name-1"] .cell .t b').first()).toHaveText('M');
    await expect(page.locator('#t-daily-brain-brief')).toBeVisible();
  });
});

test('keeps private details off the page, and the game copy low-key', async ({ page }) => {
  await ready(page);
  // Everything a visitor or a screen reader gets, except the Daily Brain Brief sheets (they quote live news)
  // and the board's flap cells (their hidden leaves keep random glyphs; the rows' screen-reader text covers them).
  const { text, links } = await page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.cal-stack, .seg, script, style').forEach((el) => el.remove());
    const attrs = Array.from(clone.querySelectorAll('[alt], [aria-label], [title]')).map((el) =>
      ['alt', 'aria-label', 'title'].map((a) => el.getAttribute(a) ?? '').join(' '),
    );
    const hrefs = Array.from(clone.querySelectorAll('[href]')).map((el) => el.getAttribute('href') ?? '');
    return { text: `${clone.textContent ?? ''} ${attrs.join(' ')}`, links: hrefs.join(' ') };
  });
  expect(`${text} ${links}`).not.toMatch(/mailto:|tel:/i);
  expect(`${text} ${links}`).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  // Link targets are left out here: the Daily Brain Brief host and the LinkedIn profile carry long digit runs.
  expect(text).not.toMatch(/\+?\d[\d ().-]{8,}\d/);
  for (const word of ['rigged', 'odds', 'casino', 'gambl', 'jackpot', 'pay the house']) {
    expect(text.toLowerCase(), word).not.toContain(word);
  }
});

test('keeps room for the first ticket, so the CV below stays put while it prints', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const cvTop = () => page.evaluate(() => document.getElementById('cv')!.getBoundingClientRect().top - innerHeight);
  // During the board's load flip, before any ticket is printed, the CV starts below the first screen.
  expect(await cvTop()).toBeGreaterThanOrEqual(0);
  await page.waitForSelector('html[data-board="ready"]');
  await expect(page.locator('#t-daily-brain-brief')).toBeVisible();
});

test('a swipe on the calendar scrolls the page; only the top of the page tears off', async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'touch only');
  await ready(page);
  const stack = page.locator('#t-daily-brain-brief .cal-stack');
  await stack.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const shown = () => stack.evaluate((el) => el.querySelector<HTMLElement>('.sheet:not([hidden])')?.dataset.label);
  const today = await shown();
  const cdp = await context.newCDPSession(page);
  const swipeDown = async (fromHeight: number) => {
    const box = (await stack.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height * fromHeight;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 14 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };

  const before = await page.evaluate(() => scrollY);
  await swipeDown(0.7);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before);
  expect(await shown()).toBe(today);

  await swipeDown(0.12);
  await expect.poll(shown).not.toBe(today);
});

test('prints as a plain CV with every project', async ({ page }) => {
  await ready(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.board')).toBeHidden();
  await expect(page.locator('.map')).toBeHidden();
  for (const id of TICKETS) {
    await expect(page.locator(`#t-${id} .t-title`)).toBeVisible();
    await expect(page.locator(`#t-${id} .mini`)).toBeHidden();
  }
  await expect(page.locator('#cv .p-contact')).toBeVisible();
});

test('tickets come out of the slot from inside the board, not on top of it', async ({ page }) => {
  await ready(page);
  await page.locator('.slot').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const atRest = await page.evaluate(() => {
    const board = document.querySelector('.board')!;
    const b = board.getBoundingClientRect();
    const slot = document.querySelector('.slot')!.getBoundingClientRect();
    const ticket = document.querySelector('#t-daily-brain-brief')!;
    const t = ticket.getBoundingClientRect();
    const x = t.left + t.width / 2;
    return {
      slotFitsTicket: slot.left <= t.left && slot.right >= t.right,
      boardCoversPaperTop: board.contains(document.elementFromPoint(x, b.bottom - 1)),
      paperRightBelowBoard: ticket.contains(document.elementFromPoint(x, b.bottom + 2)),
    };
  });
  expect(atRest).toEqual({ slotFitsTicket: true, boardCoversPaperTop: true, paperRightBelowBoard: true });

  // As the next ticket starts printing, the part still inside the board doesn't show above it.
  await page.locator('.dep[data-id="zilele-prietenilor"]').click();
  const next = page.locator('#t-zilele-prietenilor');
  await expect.poll(() => next.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  const printing = await next.evaluate((el) => {
    el.getAnimations().forEach((a) => {
      a.pause();
      a.currentTime = 0;
    });
    window.scrollTo(0, 0);
    const b = document.querySelector('.board')!.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    return { reachesAboveBoard: t.top < b.top - 4, showsAboveBoard: el.contains(document.elementFromPoint(t.left + t.width / 2, b.top - 4)) };
  });
  expect(printing).toEqual({ reachesAboveBoard: true, showsAboveBoard: false });
});
