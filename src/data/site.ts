/** Who the site is about, and the copy at the top of the page. */

export const person = {
  name: 'Mihai-Bogdan Petrutiu',
  title: 'Software engineer',
  /** The name as it flips onto the board, in two parts so it can wrap onto two rows on phones. */
  boardName: ['MIHAI-BOGDAN', 'PETRUTIU'],
};

export const links = {
  site: 'https://petrmihai.github.io',
  github: 'https://github.com/PetrMihai',
  linkedin: 'https://www.linkedin.com/in/mihai-bogdan-petru%C8%9Biu-225808233/',
};

/** The role line under the name re-flips through these every 6 seconds (until paused). */
export const roles = ['SOFTWARE ENGINEER', 'AZURE STORAGE, MICROSOFT', 'C#, .NET AND ANGULAR'];

/** What a screen reader hears instead of the rotating role line. */
export const rolesSpoken = 'Software engineer at Microsoft, working in C# and .NET on Azure Storage. Also builds with Angular.';

export const hero = {
  lede: 'I build backends, web apps, and a newsletter that writes itself.',
  support:
    'Software engineer at Microsoft, working in C# and .NET on Azure Storage. Each departure below is a working miniature of something I built, so try them.',
};

export const meta = {
  title: 'Mihai-Bogdan Petrutiu, software engineer',
  description:
    'Mihai-Bogdan Petrutiu is a software engineer at Microsoft, working in C# and .NET on Azure Storage. Pick a departure to try a working miniature of each project, then read the CV.',
};
