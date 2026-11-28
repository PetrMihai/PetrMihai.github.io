# Mihai-Bogdan Petrutiu, CV website

A CV site built as a railway departures board. The split-flap board flips in once when the page loads, and each row is a project. Choose one and the board prints a ticket that holds a working miniature of that project. The CV below the board is a yellow timetable poster, with a line map that links each technology to the jobs and projects that use it.

The four departures, in board order:

| Project | Link | What the miniature shows |
| --- | --- | --- |
| Daily Brain Brief | [Live site](https://zealous-pebble-011362003.5.azurestaticapps.net) | The latest editions from its RSS feed, on a tear-off desk calendar |
| Portfolio Viewer | None (private app) | Its real home page with sample data: scroll it, zoom into its parts, or see the phone version |
| Zilele prietenilor | None (private app) | Birthday candles and the gift rule, with made-up friends |
| Skin Gambit: Own the House | [Free demo on itch.io](https://catinpyjamas.itch.io/skin-gambit-own-the-house-demo) | Two screens from the game |

## Run it locally

You need Node.js 22.23.4 or newer (CI uses Node 26).

```sh
npm install
npm run dev        # http://localhost:4321, reloads as you edit
npm run build      # static site in dist/
npm run preview    # serves dist/ at http://localhost:4321
npm run check      # type check
```

To run the Playwright checks, build first:

```sh
npx playwright install chromium   # once
npm run build
npm test
```

They check for console errors, horizontal overflow at 360, 390 and 1440 px, keyboard access to the board rows, deep links, the line map, reduced motion, and that no email address or phone number appears on the page and the game copy stays low-key.

`npm run capture` saves review screenshots and short motion videos to `review-media/` (it needs `ffmpeg`).

## Edit the content

Everything visitors read lives in `src/data/`:

- `site.ts`: name, the lines at the top of the page, the role line that re-flips on the board, and links.
- `projects.ts`: the four departures. Each has its board row, ticket text, "Built with" list, link and status. The order of the list is the order on the board.
- `cv.ts`: about, experience, education, earlier projects, awards, languages and contact.
- `lines.ts`: the technologies (lines on the map), the stops (jobs and projects), and the two hand-drawn map layouts, one wide and one for phones. If you add a stop, give it coordinates in both layouts.

Keep these rules when you edit:

- Never publish the email address, phone number or home address from the CV PDF. Contact is GitHub and LinkedIn only.
- Portfolio Viewer shows sample data only, and Zilele prietenilor shows made-up friends only. Neither gets a link.
- Keep the game's ticket short and low-key, and lead with the engineering work.

## The Daily Brain Brief feed

`npm run build` fetches the feed at `/rss.xml` and puts the latest three editions on the calendar. If the feed can't be reached, the build uses the saved copy in `src/data/brief-snapshot.json`, so a build never fails because of it.

- `npm run snapshot:brief` refreshes the saved copy.
- `BRIEF_OFFLINE=1 npm run build` builds from the saved copy without going online.

Once the site is live, the workflow also rebuilds it every day at 06:30 UTC, after the morning edition (which goes out at 07:00 Romanian time), so the calendar shows today's page. The board and the ticket show that 07:00 schedule (`BRIEF_SCHEDULE` in `src/data/projects.ts`), not the feed's nominal 06:00 UTC timestamp.

## How it's built

- [Astro](https://astro.build) 7 with TypeScript, static output, no UI framework.
- The board, tickets, miniatures and map are rendered at build time. Small scripts in `src/scripts/` add the motion and the interactions. Without JavaScript, the board shows its final state and all four tickets are laid out one after another.
- Motion: one flip when the page loads, the role line re-flips every 6 seconds until someone presses Pause board, and everything else answers a visitor's action. With reduced motion turned on, everything appears in its end state.
- Fonts are self-hosted with Fontsource (`src/styles/fonts.css`). The game screenshots are served as AVIF and WebP by `astro:assets`.
- `public/og.png` is the link preview. Regenerate it with `npm run capture -- --social`.

## Going live on GitHub Pages

The repository is private for now. On the GitHub Free plan, Pages only publishes public repositories, so the workflow (`.github/workflows/pages.yml`) builds and tests every push but skips the deploy until you turn it on:

1. Check the commit history first, because making the repository public publishes all of it. The prototype and review media are not committed.
2. Make the repository public: **Settings > General > Danger Zone > Change visibility**. (GitHub Pro can publish Pages from a private repository instead.)
3. Choose the deploy source: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
4. Flip the switch: **Settings > Secrets and variables > Actions > Variables > New repository variable**, name `PAGES_ENABLED`, value `true`.
5. Merge this work into `main`, or run **Actions > Build and deploy > Run workflow** on `main`. The site appears at <https://petrmihai.github.io/>.

To stop publishing, set `PAGES_ENABLED` to `false`. That also stops the daily rebuild.
