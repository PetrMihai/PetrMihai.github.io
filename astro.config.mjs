// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // PetrMihai.github.io is a GitHub Pages user site, so it is served from the root.
  site: 'https://petrmihai.github.io',
  // Keep HTML whitespace rules (Astro 7 defaults to JSX rules, which drop the
  // spaces between inline elements on separate lines).
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto',
  },
  devToolbar: {
    enabled: false,
  },
});
