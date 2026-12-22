# Cloud Atlas Webcode

An interactive, scroll-driven exploration of the timelines, character connections, and recurring roles in *Cloud Atlas*. The production site is built with Astro and Vite, with D3 for the film timeline and Lenis for smooth scrolling.

[Cloud Atlas design case study ↗](https://www.yuweidesign.com/en/projects/cloud-atlas) — how 192 hand-logged scenes became six circular timelines, a character network and a map of recurring actors.

## Requirements

- Node.js 22.12 or newer
- npm 9.6.5 or newer

## Development

```bash
npm install
npm run dev
```

Astro serves the development site at `http://localhost:4321` by default.

## Production

```bash
npm run build
npm run preview
```

The static production output is written to `dist/`.

## Architecture

- `src/pages/index.astro` — page composition and application entry point
- `src/layouts/` — document metadata, global styles, and boot fallback
- `src/components/` — semantic sections and persistent visual layers
- `src/scripts/` — opening sequence, scene registry, smooth scrolling, and D3 timeline
- `src/styles/` — global visual system and responsive behavior
- `public/` — production media, fonts, and timeline data
