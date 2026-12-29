export const officialBlockIds = Object.freeze([
  "card",
  "collapsible-navigation-group",
  "grouped-mail-list",
  "icon-button-group",
  "primary-navigation-sidebar",
  "titlebar-action-overflow"
]);

export const pageRuntimePaths = new Map([
  ["@text-to-ui/components-html", "components/index.js"],
  ["@text-to-ui/components-html/styles.css", "components/_runtime/packages/components-html/src/styles.css"],
  ["@text-to-ui/components-html/pattern-shell.css", "components/_runtime/packages/components-html/src/pattern-shell.css"],
  ["@text-to-ui/component-styles", "components/_runtime/packages/component-styles/src/index.css"],
  ["@text-to-ui/tokens", "components/_runtime/packages/tokens/src/index.css"],
  ["@text-to-ui/pattern-runtime", "components/_runtime/packages/pattern-runtime/src/index.js"],
  ["@text-to-ui/pattern-runtime/styles.css", "components/_runtime/packages/pattern-runtime/src/styles.css"],
  ...officialBlockIds.map(id => [
    `@text-to-ui/components-html/blocks/${id}`,
    `components/_runtime/packages/components-html/src/blocks/${id}.js`
  ])
]);

// Required by every generated page, including those from the compact ZIP.
export const pageRuntimeEntries = Object.freeze([
    "packages/components-html/src/color-references/index.js",
    "packages/components-html/src/shared/disclosure-behavior.js",
    "packages/components-html/src/shared/sidebar-behavior.js",
    "packages/components-html/src/runtime.js", "packages/components-html/src/input/behavior.js",
    "packages/components-html/src/titlebar-overflow.js",
    "packages/components-html/src/shared/component-interactions.js",
    "packages/components-html/src/styles.css",
    "packages/components-html/src/pattern-shell.css", "packages/pattern-runtime/src/index.js",
    "packages/pattern-runtime/src/styles.css", "packages/tokens/src/index.css",
    "packages/component-styles/src/index.css"
  ]);
