/* Zilele prietenilor: blow out the candles to see who organises the gift. */
import { $, $$ } from '../util';
import { isReduced } from '../motion';
import { birthdayLine } from '../../lib/birthday';

export function initCandles(root: HTMLElement) {
  const box = $('.cd', root);
  const btn = $<HTMLButtonElement>('[data-act="blow"]', root);
  const cardA = $('.cd-card-a', root);
  const cardB = $('.cd-card-b', root);
  $('[data-count]', root).textContent = birthdayLine();

  let out = false;
  let timer: number | undefined;
  btn.addEventListener('click', () => {
    out = !out;
    window.clearTimeout(timer);
    box.classList.toggle('is-out', out);
    btn.textContent = out ? 'Light them again' : 'Blow out the candles';
    if (out) {
      timer = window.setTimeout(
        () => {
          cardA.hidden = true;
          cardB.hidden = false;
        },
        isReduced() ? 0 : 900,
      );
    } else {
      cardA.hidden = false;
      cardB.hidden = true;
      // Restart the short flicker.
      $$<SVGElement>('.cd-flame, .cd-glow', box).forEach((el) => {
        el.style.animation = 'none';
        void el.getBoundingClientRect();
        el.style.animation = '';
      });
    }
  });
}
