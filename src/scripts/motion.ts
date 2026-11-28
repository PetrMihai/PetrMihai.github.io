const query = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = query.matches;
const listeners: Array<(reduced: boolean) => void> = [];

query.addEventListener('change', (event) => {
  reduced = event.matches;
  listeners.forEach((fn) => fn(reduced));
});

export const isReduced = () => reduced;
export const onMotionChange = (fn: (reduced: boolean) => void) => {
  listeners.push(fn);
};
