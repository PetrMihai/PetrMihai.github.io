import type { ImageMetadata } from 'astro';
import type { LineId } from './lines';
import workshopShot from '../assets/game/workshop.jpg';
import labShot from '../assets/game/lab.jpg';
import homeDesktop from '../assets/portfolio/home-desktop.png';
import homePhone from '../assets/portfolio/home-phone.png';

/** Status lamps on the board. Every status is true: see the notes on each project. */
export type StatusKey = 'ontime' | 'boarding' | 'private';

export const STATUS_COLORS: Record<StatusKey, string> = {
  ontime: '#3FBF7F',
  boarding: '#F5B83D',
  private: '#9AA3AB',
};

export interface BoardRow {
  /** 5 flaps */
  time: string;
  /** 18 flaps */
  dest: string;
  /** 13 flaps */
  via: string;
  /** 12 flaps */
  status: string;
  lamp: StatusKey;
}

export interface Shot {
  src: ImageMetadata;
  /** The screen's name in the game, also used on the button that brings it to the front. */
  name: string;
  alt: string;
  caption: string;
}

/** A web app's real home page: a desktop screenshot to scroll and zoom, and its phone version. */
export interface HomeScreens {
  desktop: { src: ImageMetadata; alt: string };
  phone: { src: ImageMetadata; alt: string };
  /** Parts of the desktop page to zoom into: [x, y, width, height] in the screenshot's pixels. */
  zooms: { id: string; label: string; rect?: [number, number, number, number] }[];
}

export interface Project {
  id: 'daily-brain-brief' | 'portfolio-viewer' | 'zilele-prietenilor' | 'own-the-house';
  name: string;
  lang?: string;
  gloss?: string;
  /** Printed on the ticket's security band. */
  kind: string;
  /** What a screen reader hears for the board row. */
  spoken: string;
  description: string;
  facts?: string[];
  builtWith: { label: string; line?: LineId }[];
  board: BoardRow;
  stub: { code: string; status: string; lamp: StatusKey; box?: string; note?: string };
  link?: { href: string; label: string; qrLabel?: string };
  mini: 'brief' | 'home' | 'candles' | 'shots';
  shots?: Shot[];
  home?: HomeScreens;
  /** The miniature comes first in the ticket, full width. */
  lead?: boolean;
  /** A smaller ticket: no facts, no QR code. */
  compact?: boolean;
}

export const BRIEF_SITE = 'https://zealous-pebble-011362003.5.azurestaticapps.net';
/** When the daily automation publishes each edition: 07:00 Romanian time, every day. (The feed stamps a nominal 06:00 UTC.) */
export const BRIEF_SCHEDULE = '07:00';
const BRIEF_MONTHLY = '36 monthly briefs covering November 2023 to October 2026';
/** The last sheet of the tear-off pad. */
export const BRIEF_ARCHIVE = `${BRIEF_MONTHLY}, and a new daily edition every morning.`;

/** In board order. */
export const projects: Project[] = [
  {
    id: 'daily-brain-brief',
    name: 'Daily Brain Brief',
    kind: 'Newsletter, live',
    spoken: 'Daily Brain Brief, newsletter. Live: a new edition every morning.',
    description:
      'A morning newsletter on AI and tech, medicine and fitness, markets, and one thing worth learning. An automation researches and writes every edition, and each one is a page torn off a desk calendar.',
    facts: ['About 30 minutes of reading a day', BRIEF_MONTHLY, 'Daily editions since 26 November 2026'],
    builtWith: [
      { label: 'Astro', line: 'astro' },
      { label: 'TypeScript' },
      { label: 'GitHub Actions' },
      { label: 'Azure Static Web Apps', line: 'azure' },
      { label: 'An AI writing automation' },
    ],
    // "On time" when today's edition is out (checked against the feed in the visitor's browser), otherwise "Daily".
    // The time is the automation's schedule, in Romanian time like a station's own clock.
    board: { time: BRIEF_SCHEDULE, dest: 'DAILY BRAIN BRIEF', via: 'ASTRO AZURE', status: 'ON TIME', lamp: 'ontime' },
    stub: { code: BRIEF_SCHEDULE, status: 'On time', lamp: 'ontime', note: 'A new edition every morning.' },
    link: { href: BRIEF_SITE, label: 'Read today’s brief', qrLabel: 'QR code that opens the Daily Brain Brief site' },
    mini: 'brief',
  },
  {
    id: 'portfolio-viewer',
    name: 'Portfolio Viewer',
    kind: 'Web app, private',
    spoken: 'Portfolio Viewer, web app. Private, shown with sample data.',
    description:
      'Turns brokerage exports into one clear picture of net worth: holdings, money-weighted returns, allocation, and spending across accounts and currencies.',
    builtWith: [
      { label: '.NET 10 API', line: 'dotnet' },
      { label: 'Angular 21', line: 'angular' },
      { label: 'Chart.js' },
      { label: 'Cosmos DB', line: 'azure' },
      { label: 'Microsoft Entra sign-in', line: 'azure' },
    ],
    board: { time: 'PRIV', dest: 'PORTFOLIO VIEWER', via: '.NET ANGULAR', status: 'SAMPLE DATA', lamp: 'private' },
    stub: { code: 'PRIV', status: 'Sample data', lamp: 'private', box: 'Private app, shown with sample data.' },
    mini: 'home',
    lead: true,
    // Sample data only, in these two screenshots exactly as cropped. Don't add other screenshots of the app.
    home: {
      desktop: {
        src: homeDesktop,
        alt: "The Portfolio Viewer home page with sample data: net worth with this month's change, the accounts and holdings with sparklines, the XTB Portfolio's value, return and money put in, an allocation map coloured by profit, a chart of value against money put in, and this month's spending.",
      },
      phone: {
        src: homePhone,
        alt: "The first screen of the phone version in dark mode, with sample data: net worth, the XTB Portfolio's return and money put in, the start of the allocation map, and the bottom navigation.",
      },
      zooms: [
        { id: 'net-worth', label: 'Net worth', rect: [16, 112, 520, 236] },
        { id: 'allocation', label: 'Allocation', rect: [566, 355, 850, 575] },
        { id: 'return', label: 'Return chart', rect: [566, 960, 850, 300] },
        { id: 'page', label: 'Whole page' },
      ],
    },
  },
  {
    id: 'zilele-prietenilor',
    name: 'Zilele prietenilor',
    lang: 'ro',
    gloss: 'Romanian for “friends’ days”.',
    kind: 'Web app, private',
    spoken: 'Zilele prietenilor, birthday and gift organiser. Private app.',
    description:
      'A birthday and gift organiser for my group of friends: countdowns, wishlists, a shared calendar and email reminders, plus our rule that whoever celebrated last organises the next gift.',
    builtWith: [
      { label: '.NET', line: 'dotnet' },
      { label: 'Angular', line: 'angular' },
      { label: 'Azure App Service', line: 'azure' },
      { label: 'Email reminders' },
    ],
    board: { time: 'PRIV', dest: 'ZILELE PRIETENILOR', via: '.NET ANGULAR', status: 'PRIVATE', lamp: 'private' },
    stub: { code: 'PRIV', status: 'Private', lamp: 'private', box: 'Private app, shown with made-up friends.' },
    mini: 'candles',
  },
  {
    id: 'own-the-house',
    name: 'Skin Gambit: Own the House',
    kind: 'Game, free demo',
    spoken: 'Skin Gambit: Own the House, game. Boarding: the free demo is playable now.',
    description:
      'An incremental game about collecting and polishing weapon skins, made in Godot 4. Start in a back room, upgrade and automate, and work your way up to owning the place. The free demo plays in the browser.',
    builtWith: [{ label: 'Godot 4', line: 'godot' }],
    // "Boarding" because the demo is playable now.
    board: { time: 'DEMO', dest: 'OWN THE HOUSE', via: 'GODOT ITCH.IO', status: 'BOARDING', lamp: 'boarding' },
    stub: { code: 'DEMO', status: 'Boarding', lamp: 'boarding' },
    link: { href: 'https://catinpyjamas.itch.io/skin-gambit-own-the-house-demo', label: 'Play the free demo on itch.io' },
    mini: 'shots',
    shots: [
      {
        src: workshopShot,
        name: 'Workshop',
        alt: 'The workshop screen: a rifle skin on the polishing bench, a list of items to polish, and upgrades such as bench bots.',
        caption: 'Polish skins by hand, then hire bench bots to do it for you.',
      },
      {
        src: labShot,
        name: 'Lab',
        alt: 'The lab screen: five items in a contract, the possible outputs, and upgrades that sign contracts automatically.',
        caption: 'Combine five items into a better one, then automate the contracts.',
      },
    ],
    compact: true,
  },
];
