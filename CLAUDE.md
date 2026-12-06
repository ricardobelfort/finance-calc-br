# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Static personal-finance site for Brazil (pt-BR content), deployed on Vercel at https://www.financecalcbr.com.br. Markdown in `src/content/` is turned into HTML in `public/` by a custom Node build script. No framework, no bundler, vanilla JS in the browser.

## Commands

```bash
npm run build   # node scripts/build.mjs: wipes public/ and regenerates everything
npm run dev     # build + serve public/ on http://localhost:3000
npm start       # serve public/ without rebuilding
npm test        # checks calculator math against official examples (scripts/test-calculators.mjs)
```

There is no linter or formatter. `npm test` only covers calculator logic. Verify other changes by running `npm run build` and checking the generated HTML in `public/` or in the browser. `public/` is gitignored; Vercel runs the build itself (`vercel.json`: `buildCommand`, `outputDirectory: public`, `cleanUrls`).

## Build pipeline (`scripts/build.mjs` + `scripts/markdown.mjs` + `src/templates/layout.html`)

- `build.mjs` walks `src/content/**/*.md`, and for each file: parses frontmatter, converts the body to HTML, fills `src/templates/layout.html`, and writes `public/<route>/index.html`. It then writes `sitemap.xml`, `robots.txt`, copies `src/assets/{css,js,images}` to `public/assets/`, and copies `ads.txt` to the root.
- **Layout**: `src/templates/layout.html` holds the page shell (head/meta/OG/GA/AdSense, navbar, footer) with `{{placeholders}}`. `generateHTML()` in `build.mjs` computes the values (escaped title/description, breadcrumbs, JSON-LD, author box) and `renderTemplate()` throws if a placeholder has no value. Navbar/footer edits go in the template; per-page logic goes in `generateHTML()`.
- **Markdown** is rendered by `markdown-it` in `scripts/markdown.mjs`, with `html: true` (content is trusted), heading ids via `markdown-it-anchor` (accent-stripped slugs, h2–h4), tables wrapped in `<div class="table-wrap">`, external links opened in a new tab, lazy images, and line breaks preserved inside blockquotes. Markdown is not parsed inside raw HTML blocks such as `<details>`, so write `<strong>`/`<a>` there instead of `**`/`[]()`.
- **Frontmatter** is parsed as YAML (`yaml` package), so quote values containing `: `. Used keys: `title`, `description`, `image`, `imageAlt`, `bodyClass`, `breadcrumb` (label for the last crumb, since slugs have no accents), `date` and `updated` (`"YYYY-MM-DD"`). `updated` drives the "Atualizado em" author box, sitemap `lastmod` and JSON-LD `dateModified`, so bump it whenever a page's content changes. Leaf pages (route depth > 1) get `Article` + `BreadcrumbList` JSON-LD; section labels for breadcrumbs live in `SECTION_LABELS`.
- Content is YMYL (finance/tax): verify figures against official sources (Receita, BCB) before publishing.

## Routing (from file location, in `getRouteFromPath`)

| Source | Route |
| --- | --- |
| `pages/index.md` | `/` |
| `pages/<name>.md` | `/<name>` |
| `hubs/<name>.md` | `/<name>` (topic hub pages) |
| `calculators/<name>.md` | `/calculadoras/<name>` |
| `artigos/<prefix>-<rest>.md` | `/<prefix>/<rest>` for prefix in `cartao`, `emprestimos`, `orcamento`, `investimentos`, `pix` |
| `artigos/<anything-else>.md` | `/financiamento/<name>` |

Adding a new article cluster requires adding its prefix to the `prefixes` array in `build.mjs`, a hub in `src/content/hubs/`, and usually a navbar link in `src/templates/layout.html`. When renaming or moving a page, add a permanent redirect in `vercel.json` (existing ones show the pattern) because URLs are indexed by Google.

## Calculators

- A calculator page is a markdown file in `src/content/calculators/` that contains a placeholder `<div data-calculator="slug"></div>`.
- `src/assets/js/calc/calculator-loader.js` (loaded on every page) finds placeholders, looks up the slug in its `map` → script path, loads that script once, then mounts it. Several slugs can alias the same script.
- Two script styles are supported: the current pattern registers `window.__financeCalc["slug"] = { render(container) }` (see `cashback-milhas.js`); older scripts self-initialize on load.
- New calculator = new script in `src/assets/js/calc/` + entry in the loader's `map` + markdown page with the placeholder. Expose pure calc functions on the registry object next to `render` and add official-example asserts to `scripts/test-calculators.mjs` (see `salario-liquido.js`). Tax tables (INSS/IR) change every year: update the constants and tests each January.

## Other notes

- Styles: `src/assets/css/base.css` (CSS variables, light/dark theme) and `components.css`. `src/assets/js/app.js` handles theme toggle and mobile menu.
- `/assets/*` is served with a 1-year immutable cache header (`vercel.json`). The build appends `?v=<hash of src/assets>` to CSS/JS URLs in the layout, and `calculator-loader.js` forwards its own `?v=` to calculator scripts, so any asset change busts the cache. Asset URLs added elsewhere must follow the same pattern.
- Older docs (`README.md`, `STRUCTURE.md`, `EXTENDING.md`, `PROJECT_SUMMARY.md`) predate the multi-cluster layout and list only the first calculator; trust the code over them.
