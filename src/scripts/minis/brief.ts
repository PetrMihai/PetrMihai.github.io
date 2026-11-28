/* Daily Brain Brief: tear the day off the desk calendar (button, or drag the page down). */
import { $, $$ } from '../util';
import { isReduced } from '../motion';

export function initBrief(root: HTMLElement) {
  const stack = $('.cal-stack', root);
  const btn = $<HTMLButtonElement>('[data-act="tear"]', root);
  const tip = $('.cal-tip', root);
  const grip = $('.cal-grip', root);
  const live = $('[data-live]', root);
  const sheets = $$('.sheet', stack);
  const last = sheets.length - 1;
  let top = 0;
  let busy = false;

  if (window.matchMedia('(pointer: coarse)').matches) tip.textContent = 'Or pull the top of the page down.';

  const sync = () => {
    sheets.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== top)));
    const atEnd = top === last;
    btn.textContent = atEnd ? 'Back to today' : 'Tear off a day';
    tip.hidden = atEnd;
    grip.hidden = atEnd;
  };
  sync();

  async function tear(fromTransform = 'none') {
    if (busy) return;
    busy = true;
    if (top === last) {
      sheets.forEach((s) => {
        s.getAnimations().forEach((a) => a.cancel());
        s.hidden = false;
        s.classList.remove('torn');
        s.style.transform = '';
      });
      top = 0;
      sync();
      if (!isReduced()) {
        await sheets[0]
          .animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
          .finished.catch(() => {});
      }
      live.textContent = `Back to ${sheets[0].dataset.label}.`;
      busy = false;
      return;
    }
    const sheet = sheets[top];
    if (!isReduced()) {
      sheet.classList.add('torn');
      await sheet
        .animate(
          [
            { transform: fromTransform, opacity: 1 },
            { transform: 'translate(3px, 10px) rotate(-3deg)', opacity: 1, offset: 0.2 },
            { transform: 'translate(46px, 125%) rotate(15deg)', opacity: 0 },
          ],
          { duration: 760, easing: 'cubic-bezier(.45,.05,.8,.55)', fill: 'forwards' },
        )
        .finished.catch(() => {});
    }
    sheet.hidden = true;
    sheet.style.transform = '';
    top += 1;
    sync();
    live.textContent = top === last ? 'That was the last page of this pad. The archive continues on the site.' : `Showing ${sheets[top].dataset.label}.`;
    busy = false;
  }
  btn.addEventListener('click', () => void tear());

  // Drag the page down to tear it off. Touch and pen drags start only on the top of the page (the grip),
  // so a swipe anywhere else on the calendar still scrolls the page.
  stack.addEventListener('pointerdown', (e) => {
    if (busy || e.button > 0 || top === last) return;
    if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.cal-grip')) return;
    const sheet = sheets[top];
    const y0 = e.clientY;
    let done = false;
    stack.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const dy = Math.max(0, ev.clientY - y0);
      const t = `translateY(${(dy * 0.35).toFixed(1)}px) rotate(${(-Math.min(dy, 140) * 0.03).toFixed(2)}deg)`;
      if (!isReduced()) sheet.style.transform = t;
      if (dy > 64 && !done) {
        done = true;
        stop();
        void tear(isReduced() ? 'none' : t);
      }
    };
    const up = () => {
      stop();
      if (done) return;
      const t = sheet.style.transform;
      sheet.style.transform = '';
      if (t && !isReduced()) sheet.animate([{ transform: t }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    const stop = () => {
      stack.removeEventListener('pointermove', move);
      stack.removeEventListener('pointerup', up);
      stack.removeEventListener('pointercancel', up);
    };
    stack.addEventListener('pointermove', move);
    stack.addEventListener('pointerup', up);
    stack.addEventListener('pointercancel', up);
  });
}
