# HTML Output Rules

Use this reference before implementing final HTML/CSS.

## Output

- Keep page and component source as separate ES modules. Default delivery is `out/<page-id>/index.html`, an empty #app host loading external classic `runtime/app.js` and `styles/app.css`; it renders dynamically under file://. The preview folder retains original modules under src/. The source project main.js imports components through the generated entry; it is not the double-click entry. See offline-delivery.md.
- Use semantic HTML and real interactive controls.
- Target HarmonyOS PC windows and approved desktop sizes. Do not add mobile behavior unless the platform contract changes.
- Render edge-to-edge in the browser viewport. Keep `html`, `body`, and `#app` free of outer margin, padding, max-width, decorative border, radius, or shadow.
- Use registered HTML components and canonical Tokens. Do not copy a Pixso capture board or preview backdrop into the page.
- Resolve icons through `assets/icons/icon-aliases.json`. Use `scripts/export-icon-sprite.mjs` for registered SVG symbols; do not draw approximate paths.
- Keep the browser delivery artifact and any external design-tool capture copy separate.
- Keep CSS under styles/: main.js imports styles/index.css once. Scripts own index.css, base.css and style-manifest.json; the model owns styles/page-composition.css without @import. Keep canonical shared CSS in components/_runtime/ and verify its manifest instead of copying rules into the page.
- Page CSS styles declared business groups only. Do not override component internals or Pattern-owned shell geometry.

## Token and component contract

For reusable or dual-output work, copy exact mappings from `assets/design-system/dual-output-token-map.json` into `page-spec.json`. Use canonical CSS variables directly; never replace them with resolved values copied from Pixso or computed browser styles.

Avoid hardcoded visible colors and fixed design metrics. SVG icons inherit semantic color through `currentColor`; filters do not count as Token bindings. A project-specific exception must be documented in its design rule.

## Delivery

Default to `<workspace>/outputs/` or the user-configured output root. Use descriptive kebab-case filenames and avoid overwriting existing user files. Keep product UI free of implementation instructions.

## Developer Handoff Quality (for Designer → Frontend Reuse)

The primary goal is that frontend engineers can replace Mock data with real APIs **without rewriting UI templates, spacing, tokens, or interaction details**. Keep generated code lightweight (no unnecessary build framework) while following four rules:

1. **Right-sized module splitting**: Split by clear business responsibility, interaction complexity, and reuse value—not by line count or file count. Avoid trivial pass-through wrappers (e.g., 5–15 line wrappers around one component) and avoid stuffing unrelated dialogs/flows into a single module.
2. **Single source for shared components**: Always import public components and Blocks from `@text-to-ui/components-html` (or the managed runtime). Never copy a second mutable copy of Skill components into business folders (e.g., `src/skill/`). When a reusable variant is missing, extend the Skill component once instead of patching internals per page.
3. **Decouple UI from Mock data**: Keep sample datasets, large static catalogs (e.g., font tables), and mock-side calculations (counts, filtering, sorting, pagination totals) under `src/api/mock/` and expose them through thin `src/api/` functions. Page modules should render returned view data and handle user events so deleting Mock does not require rewriting templates.
4. **Readable source style**: Format generated JS/CSS cleanly with consistent spacing, indentation, and descriptive names. Avoid minified/one-line multi-statement code, deeply nested ternaries, and oversized inline HTML expressions; extract complex branches into small named helpers and remove dead code or misleading placeholder defaults.
5. **Multi-page pluggable module boundary**: Make each page self-contained so separately generated pages can be combined into one multi-module app with minimal effort:
   - Keep each page in its own folder `src/pages/<page-id>/` (`index.js` + `styles.css`), paired with `src/api/<page-id>.js` and `src/api/mock/<page-id>.js`.
   - Export a clean `mount(host, ctx)` lifecycle function returning an `unmount()` cleanup (removing timers, `document`/`window` listeners, and overlays).
   - Scope page-private CSS under `[data-page="<page-id>"]` or a dedicated module prefix (e.g. `.cal-*`, `.ct-*`); never write bare global classes like `.toolbar` or `.header`.
   - Wire multi-module shells through a small module registry array (`{ id, label, icon, mount }`) so adding a new view only requires copying its folder and adding one entry.

## Browser review

Check the first viewport, page density, text fit at approved desktop sizes, and the primary workflow. Exercise relevant hover, focus, error, disabled, selected, loading, modal, and menu states. If browser inspection was not performed, say so.
