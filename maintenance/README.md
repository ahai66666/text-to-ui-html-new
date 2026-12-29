# New skill maintenance

The installed text-to-ui-html snapshot is the initial upstream, recorded by semantic source version and file hashes in origin.json. This project is independent after the copy. Never read or modify the old installation during normal builds.

Canonical inputs: packages/component-contracts/src/components/, references/components/component-selection-rules.json, Pattern contracts and implementation modules. consumer/catalog.json and consumer/coverage.json are built artifacts. Default values/types are documented only from inspected literal destructuring defaults; unknown types remain unasserted. Callback and arbitrary style parameters are explicitly not exposed in the JSON consumer.

The component counts and last table column in references/components_index.md come from the consumer contracts. Edit the usage notes in the first three columns. Add one row for each new component. The rebuild and --check commands verify the interface column, component coverage and catalog.

Historical measurements and the origin snapshot are for maintenance only. The HTML workflow ends with delivery of the complete offline project. Maintain design mappings separately from the delivery workflow.

Build order after canonical changes:

```sh
node scripts/rebuild-skill.mjs
node scripts/rebuild-skill.mjs --check
node --test tests/*.test.mjs
node scripts/skill-distribution.mjs pack --out outputs/text-to-ui-html-new.zip
```

Runtime title-slot composition lives in Pattern Runtime; generators provide values only. Empty consumed slots retain cardinality without repeating controls. Text-only content recipes cannot contain component or custom UI nodes.

The consumer pack omits the gallery and duplicate Token maps. It includes the item helper used by list-card. The empty helper ships with the gallery. Compact JSON is applied before rebuilding machine hashes. It retains normative fragments required by the reused pipeline; removing them without changing its loading contract is unsafe. The remaining pipeline therefore still has some maintenance-named index dependencies. It is not a completely new generator.

Acorn 8.16.0 is vendored under MIT; see vendor/ACORN-LICENSE. It parses supported ESM for portable linking, not regex import rewriting. The linker rejects cycles and mutable exports instead of approximating live-binding semantics. Browser verification is a small implementation check, not a new acceptance workflow.

Optional browser check: provide TUI_PLAYWRIGHT (installed playwright-core package directory), and optionally TUI_CHROME (browser executable), then run maintenance/check-browser.mjs from this project. This command opens the multi-file file:// entries without starting an HTTP server. Default delivery and its boundaries are in references/offline-delivery.md.

Resource policy: only explicit runtime references belong in default output; dynamic source resources need declared src options. Previously public resource IDs are versioned. Any removal must be a recorded compatibility change, not indefinite retention of old examples.
