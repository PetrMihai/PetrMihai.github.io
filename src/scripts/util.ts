export function $<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

export const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
export const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const hhmm = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

/** Polite announcement for screen readers (the page's shared live region). */
export function announce(message: string) {
  const region = document.getElementById('announce');
  if (!region) return;
  region.textContent = '';
  setTimeout(() => {
    region.textContent = message;
  }, 80);
}
