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
  { id: 'microsoft', name: 'Microsoft', kind: 'job', lines: ['dotnet', 'azure'] },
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
    box: [810, 344],
    lines: {
      astro: { label: [104, 36], d: 'M114 36H380L416 72H470' },
      azure: { label: [104, 84], d: 'M114 84H500L536 120H740' },
      // .NET passes JWX alongside AWS, rises to meet Azure at Microsoft, then rejoins the bundle.
      dotnet: { label: [104, 132], d: 'M114 132H270L306 96H360L396 132H740' },
      aws: { label: [104, 180], d: 'M114 180H170L206 144H230' },
      angular: { label: [104, 228], d: 'M114 228H520L604 144H740' },
      godot: { label: [104, 282], d: 'M114 282H450' },
      python: { label: [104, 326], d: 'M114 326H200' },
    },
    stations: {
      microsoft: { cap: [319, 74, 22, 32], label: [330, 62, 'middle'] },
      accesa: { dot: [200, 228], label: [200, 255, 'middle'] },
      jwx: { cap: [219, 122, 22, 32], label: [230, 174, 'middle'] },
      thesis: { dot: [200, 326], label: [216, 331.5, 'start'] },
      'daily-brain-brief': { cap: [459, 62, 22, 32], label: [470, 50, 'middle'] },
      'own-the-house': { dot: [450, 282], label: [450, 309, 'middle'] },
      'zilele-prietenilor': { cap: [609, 110, 22, 44], label: [620, 98, 'middle'] },
      'portfolio-viewer': { cap: [729, 110, 22, 44], label: [740, 178, 'middle'] },
    },
  },
  phone: {
    box: [340, 556],
    lines: {
      azure: { label: [62, 28], d: 'M70 28H166A10 10 0 0 1 176 38V318' },
      astro: { label: [62, 76], d: 'M70 76H154A10 10 0 0 1 164 86V110' },
      dotnet: { label: [62, 140], d: 'M70 140H154A10 10 0 0 1 164 150V430' },
      // Angular steps left after Portfolio Viewer, so Accesa's stop sits clear of the .NET line.
      angular: { label: [62, 214], d: 'M70 214H142A10 10 0 0 1 152 224V336L128 360V384' },
      aws: { label: [62, 430], d: 'M70 430H152' },
      godot: { label: [62, 486], d: 'M70 486H120' },
      python: { label: [62, 532], d: 'M70 532H120' },
    },
    stations: {
      'daily-brain-brief': { cap: [154, 99, 32, 22], label: [204, 115.5, 'start'] },
      microsoft: { cap: [154, 165, 32, 22], label: [204, 181.5, 'start'] },
      'zilele-prietenilor': { cap: [142, 247, 44, 22], label: [204, 263.5, 'start'] },
      'portfolio-viewer': { cap: [142, 307, 44, 22], label: [204, 323.5, 'start'] },
      accesa: { dot: [128, 384], label: [110, 389.5, 'end'] },
      jwx: { cap: [142, 419, 32, 22], label: [182, 435.5, 'start'] },
      'own-the-house': { dot: [120, 486], label: [138, 491.5, 'start'] },
      thesis: { dot: [120, 532], label: [138, 537.5, 'start'] },
    },
  },
};
