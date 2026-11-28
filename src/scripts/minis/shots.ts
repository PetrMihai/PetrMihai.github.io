/* Own the House: flip between two screens of the game, dealt like cards. */
import { $, $$ } from '../util';

export function initShots(root: HTMLElement) {
  const cards = $$('.gs-card', root);
  const cap = $('.gs-cap', root);
  const btn = root.querySelector<HTMLButtonElement>('[data-act="flip"]');
  if (!btn || cards.length < 2) return;
  let front = 0;

  const show = () => {
    cards.forEach((card, i) => {
      const pos = (i - front + cards.length) % cards.length;
      card.dataset.pos = String(Math.min(pos, 1));
      card.setAttribute('aria-hidden', String(pos !== 0));
    });
    const current = cards[front];
    const next = cards[(front + 1) % cards.length];
    const name = document.createElement('b');
    name.textContent = `${current.dataset.name}.`;
    cap.replaceChildren(name, ` ${current.dataset.caption}`);
    btn.textContent = `Show the ${(next.dataset.name ?? '').toLowerCase()}`;
  };
  const flip = () => {
    front = (front + 1) % cards.length;
    show();
  };

  btn.addEventListener('click', flip);
  cards.forEach((card) => card.addEventListener('click', flip));
}
