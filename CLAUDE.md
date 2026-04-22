# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server:** `npm start` — starts webpack dev server with HMR at localhost, opens browser automatically
- **Production build:** `npm run build` — outputs optimized bundle to `dist/`
- No test or lint commands are configured.

## Architecture

HTML5 Boilerplate-based web project bundled with Webpack 5. The project is in early development — `js/app.js` is the entry point but is currently empty.

**Webpack config split:**
- `webpack.common.js` — shared config: entry at `js/app.js`, output to `dist/js/app.js`
- `webpack.config.dev.js` — merges common, enables source maps and live reload
- `webpack.config.prod.js` — merges common, uses `html-webpack-plugin` to process `index.html` and `copy-webpack-plugin` to copy `img/`, `css/`, `js/vendor/`, icons, manifests, `robots.txt`, and `404.html` into `dist/`

**Static layout:** CSS lives in `css/style.css`, third-party scripts go in `js/vendor/` (both directories have `.gitkeep` placeholders). Images go in `img/`. The `dist/` directory is generated and gitignored.

**Editor conventions** (`.editorconfig`): UTF-8, LF line endings, 2-space indent.
