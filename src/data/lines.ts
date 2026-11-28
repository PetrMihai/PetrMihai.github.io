/**
 * Technologies as transit lines. Each line runs through the jobs and projects that use it.
 * The poster's line map, the skills legend and the "Built with" dots on the tickets all read from here.
 */

export type LineId = 'dotnet' | 'angular' | 'azure' | 'aws' | 'astro' | 'python' | 'godot';

export interface Line {
  id: LineId;
  /** Label at the start of the line on the map. */
  name: string;
  color: string;
  /** How the skill reads in the legend under the map. */
  skill: string;
}

export const lines: Line[] = [
  { id: 'dotnet', name: '.NET', color: '#6B4FBB', skill: 'C# and .NET' },
  { id: 'angular', name: 'Angular', color: '#D2283C', skill: 'TypeScript and Angular' },
  { id: 'azure', name: 'Azure', color: '#1A9AD6', skill: 'Azure' },
  { id: 'aws', name: 'AWS', color: '#8A5A2B', skill: 'AWS and Terraform' },
  { id: 'astro', name: 'Astro', color: '#F26A1B', skill: 'Astro' },
  { id: 'python', name: 'Python', color: '#2E8B57', skill: 'Python' },
  { id: 'godot', name: 'Godot', color: '#3C7EBF', skill: 'Godot' },
];

/** Skills that are not lines on the map. */
export const moreSkills = [
  'JavaScript and React',
  'C and C++',
  'PostgreSQL',
  'RabbitMQ',
  'Git and GitHub Actions',
  'Playwright',
];

export type StationKind = 'project' | 'job' | 'study';

export interface Station {
  /** For projects, the id of the ticket the stop prints. */
  id: string;
  name: string;
  kind: StationKind;
  lines: LineId[];
  lang?: string;
}

/** Listed in travel order, so each line's stops read jobs first, then projects. */
export const stations: Station[] = [
  { id: 'microsoft', name: 'Microsoft', kind: 'job', lines: ['azure'] },
  { id: 'accesa', name: 'Accesa', kind: 'job', lines: ['angular'] },
  { id: 'jwx', name: 'JWX', kind: 'job', lines: ['dotnet', 'aws'] },
  { id: 'thesis', name: 'Thesis: hate-speech LSTM', kind: 'study', lines: ['python'] },
  { id: 'daily-brain-brief', name: 'Daily Brain Brief', kind: 'project', lines: ['astro', 'azure'] },
  { id: 'own-the-house', name: 'Own the House', kind: 'project', lines: ['godot'] },
  { id: 'zilele-prietenilor', name: 'Zilele prietenilor', kind: 'project', lines: ['azure', 'dotnet', 'angular'], lang: 'ro' },
  { id: 'portfolio-viewer', name: 'Portfolio Viewer', kind: 'project', lines: ['azure', 'dotnet', 'angular'] },
];

export const stopsOn = (line: LineId) => stations.filter((s) => s.lines.includes(line));

type Anchor = 'start' | 'middle' | 'end';

export interface MapLayout {
  box: [number, number];
  /** Per line: where its name sits (right-aligned) and the track it runs along. */
  lines: Record<LineId, { label: [number, number]; d: string }>;
  /** Per station: a capsule [x, y, w, h] for interchanges or a dot [cx, cy], and its label [x, y, anchor]. */
  stations: Record<string, { cap?: [number, number, number, number]; dot?: [number, number]; label: [number, number, Anchor] }>;
}

/**
 * Two hand-drawn layouts: a wide one for the poster and a vertical one for phones.
 * Lines that share a stop run side by side 12 units apart, and no two lines cross.
 */
export const mapLayouts: Record<'wide' | 'phone', MapLayout> = {
  wide: {
    box: [790, 344],
    lines: {
      astro: { label: [104, 36], d: 'M114 36H300L336 72H420' },
      azure: { label: [104, 84], d: 'M114 84H484L520 120H720' },
      angular: { label: [104, 132], d: 'M114 132H720' },
      dotnet: { label: [104, 180], d: 'M114 180H484L520 144H720' },
      aws: { label: [104, 228], d: 'M114 228H250L286 192H300' },
      godot: { label: [104, 282], d: 'M114 282H420' },
      python: { label: [104, 326], d: 'M114 326H250' },
    },
    stations: {
      microsoft: { dot: [250, 84], label: [250, 111, 'middle'] },
      accesa: { dot: [250, 132], label: [250, 159, 'middle'] },
      jwx: { cap: [289, 170, 22, 32], label: [300, 221, 'middle'] },
      thesis: { dot: [250, 326], label: [266, 331.5, 'start'] },
      'daily-brain-brief': { cap: [409, 62, 22, 32], label: [420, 50, 'middle'] },
      'own-the-house': { dot: [420, 282], label: [420, 309, 'middle'] },
      'zilele-prietenilor': { cap: [589, 110, 22, 44], label: [600, 98, 'middle'] },
      'portfolio-viewer': { cap: [709, 110, 22, 44], label: [720, 178, 'middle'] },
    },
  },
  phone: {
    box: [340, 532],
    lines: {
      azure: { label: [62, 28], d: 'M70 28H166A10 10 0 0 1 176 38V296' },
      astro: { label: [62, 92], d: 'M70 92H154A10 10 0 0 1 164 102V122' },
      angular: { label: [62, 160], d: 'M70 160H154A10 10 0 0 1 164 170V350' },
      dotnet: { label: [62, 186], d: 'M70 186H142A10 10 0 0 1 152 196V404' },
      aws: { label: [62, 404], d: 'M70 404H140' },
      godot: { label: [62, 462], d: 'M70 462H120' },
      python: { label: [62, 510], d: 'M70 510H120' },
    },
    stations: {
      microsoft: { dot: [176, 64], label: [200, 69.5, 'start'] },
      'daily-brain-brief': { cap: [154, 111, 32, 22], label: [204, 127.5, 'start'] },
      'zilele-prietenilor': { cap: [142, 225, 44, 22], label: [204, 241.5, 'start'] },
      'portfolio-viewer': { cap: [142, 285, 44, 22], label: [204, 301.5, 'start'] },
      accesa: { dot: [164, 350], label: [184, 355.5, 'start'] },
      jwx: { cap: [130, 393, 32, 22], label: [180, 409.5, 'start'] },
      'own-the-house': { dot: [120, 462], label: [138, 467.5, 'start'] },
      thesis: { dot: [120, 510], label: [138, 515.5, 'start'] },
    },
  },
};
