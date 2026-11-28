/**
 * Portfolio Viewer's signature chart: value vs money put in. Shared by the
 * server render (the SVG paths) and the browser (the scrubber readout).
 * Sample data only.
 */

export type Month = [short: string, full: string, put: number, value: number];

export const PV_DATA: Month[] = [
  ['Mar', 'March', 6000, 6050],
  ['Apr', 'April', 6800, 6700],
  ['May', 'May', 7600, 7950],
  ['Jun', 'June', 8400, 8900],
  ['Jul', 'July', 9200, 9650],
  ['Aug', 'August', 10000, 10600],
  ['Sep', 'September', 10800, 11700],
  ['Oct', 'October', 11600, 12500],
  ['Nov', 'November', 12400, 13782],
];

export const PV = { W: 480, H: 236, L: 46, R: 12, T: 12, B: 28, MIN: 5500, MAX: 15000 };
export const PV_TICKS = [6000, 8000, 10000, 12000, 14000];

const n = PV_DATA.length;
const r2 = (v: number) => Math.round(v * 100) / 100;

export const pvX = (i: number) => r2(PV.L + (i * (PV.W - PV.L - PV.R)) / (n - 1));
export const pvY = (v: number) => r2(PV.T + (1 - (v - PV.MIN) / (PV.MAX - PV.MIN)) * (PV.H - PV.T - PV.B));

export const eur = (v: number) => `€${Math.round(Math.abs(v)).toLocaleString('en-GB')}`;
export const signed = (v: number) => `${v < 0 ? '−' : '+'}${eur(v)}`;
export const pct = (gain: number, base: number) => `${gain < 0 ? '−' : ''}${Math.abs((gain / base) * 100).toFixed(1)}%`;

export function pvReadout(i: number) {
  const [short, full, put, value] = PV_DATA[i];
  const gain = value - put;
  return {
    short,
    value: eur(value),
    put: eur(put),
    ret: `${signed(gain)} (${pct(gain, put)})`,
    negative: gain < 0,
    spoken: `${full}: value ${eur(value)}, money put in ${eur(put)}, return ${signed(gain)} (${pct(gain, put)})`,
  };
}

export function pvPaths() {
  const { W, H } = PV;
  // Monotone cubic through the value points, so the line never overshoots between months.
  const pts = PV_DATA.map((d, i) => [pvX(i), pvY(d[3])]);
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    slope[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const m = [slope[0]];
  for (let i = 1; i < n - 1; i++) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  m[n - 1] = slope[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * slope[i];
      m[i + 1] = t * b * slope[i];
    }
  }
  let valueD = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    valueD += `C${r2(x0 + h)} ${r2(y0 + m[i] * h)} ${r2(x1 - h)} ${r2(y1 - m[i + 1] * h)} ${x1} ${y1}`;
  }
  const steps: [number, number][] = [[pvX(0), pvY(PV_DATA[0][2])]];
  for (let i = 1; i < n; i++) {
    steps.push([pvX(i), pvY(PV_DATA[i - 1][2])]);
    steps.push([pvX(i), pvY(PV_DATA[i][2])]);
  }
  const stepD = steps.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');
  const backD = steps.slice().reverse().map((p) => `L${p[0]} ${p[1]}`).join('');
  const through = steps.map((p) => `L${p[0]} ${p[1]}`).join('');
  return {
    valueD,
    stepD,
    gapD: `${valueD}${backD}Z`,
    aboveD: `M${pvX(0)} 0${through}L${pvX(n - 1)} 0Z`,
    belowD: `M${pvX(0)} ${H}${through}L${pvX(n - 1)} ${H}Z`,
    width: W,
  };
}
