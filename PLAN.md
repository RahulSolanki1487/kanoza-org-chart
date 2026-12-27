# Goal
An open-source, interactive org chart for Angular (19+), React and Vue 3: one framework-free core plus three thin wrappers, ready to publish to npm. Nothing is published to npm.

# Constraints (every executor follows these)
- pnpm workspace, TypeScript 5.8 (Angular 19 limit), Vite library builds, ng-packagr for Angular, Vitest, Playwright, ESLint, one demo app per framework (no Storybook). Licence MIT.
- Windows host: scripts in package.json or Node `.mjs` only. No bash scripts, no `rm -rf`, no inline env syntax.
- No global installs. Run pnpm as `corepack pnpm`, with `store-dir=.pnpm-store` in `.npmrc` and Playwright browsers installed with `PLAYWRIGHT_BROWSERS_PATH=0` (set from a Node script).
- Branch `develop`. Commit after each gate passes review and local CI. After gate 3: push `develop`, open a PR to `main` and merge it with `gh pr merge --admin` (approved by the owner), only if local CI passes. No npm publish.
- Local CI: `corepack pnpm run ci` (a Node script, `scripts/ci.mjs`) runs frozen install, lint, typecheck, unit tests, build, and from the gate that adds them, the Playwright and package checks. It stops at the first failure with a non-zero exit. Executors never push or merge.
- SOLID: inject clock, timers, DOM measurement, loaders and exporters; pick behaviour from lists or maps, not `switch` on type or mode; keep interfaces small; add an interface only where a layer or a test needs it.
- Packages `kanoza-orgchart-{core,angular,react,vue}` (all free on npm on 2026-12-27; recheck before first publish).
- Executors touch only their task's files, run their own tests and build, and report in at most 15 lines.

# Layout of the repo
`packages/{core,react,angular,vue}`, `demos/{react,angular,vue}`, `demos/shared` (fictitious data), `e2e/`, `scripts/`.
Core modules: `tree/ layout/ store/ viewport/ data/ details/ search/ a11y/ export/ styles/`.

# API contract (same names in all wrappers)
- Options: `data, fields, detailFields, detailMode ('panel' default | 'inline' | 'popover'), enableCustomDetails (false), detailTemplate, orientation ('vertical' default | 'horizontal'), compact, initialDepth, loadChildren, searchNodes, toolbar (true)`.
- `fields` keys: `id, parentId, dottedParentIds (array or comma-separated), type (person|vacant|assistant), name, title, department, photo, childCount, employeeId, email, phone, location, joiningDate`.
- `FieldDef = {key, label, type?: 'text'|'email'|'phone'|'date'}`.
- Events: `nodeClick, expandChange, dataError`. Methods: `fit(), focusNode(id), expandAll(), collapseAll(), exportAs('png'|'pdf')`.
- Native templates: React `renderDetail(person)`, Vue `#detail="{ person }"`, Angular `<ng-template orgDetail let-person>`. A native template wins over `detailTemplate`. Both are ignored unless `enableCustomDetails` is true.
- Core to wrapper: a controller with `subscribe/getSnapshot` (positioned nodes, connector paths, UI state), actions, and `reportSize(id, width, height)`. Wrappers only render, measure and forward events.
- `dataError` payload: `{type:'orphan'|'duplicate'|'cycle', ids}`. Orphans are shown as roots; the first of a duplicate id wins; a cycle is broken so its first row in the data becomes a root.
- Team count = direct reports, vacancies included, assistants excluded (as in the mockup).

# Design tokens (from the mockups)
Card 200×84, radius 12, border `#dee2e6`; 40px round avatar `#cfe2ff` on `#084298`; accent `#0d6efd`; canvas `#f8f9fa`; connectors `#adb5bd` 1.5px; dotted-line `#6f42c1` dashed `5 5` with a legend; selected = 2px accent; search match = `#fff3cd` with `#997404` border; vacant = 1.5px dashed `#6c757d`, `?` avatar. Toolbar 64px (search, orientation, expand all, fit, export), zoom buttons bottom left, side panel 340px, bottom sheet under 600px wide, touch targets 44px.

# Tasks

## Gate 1: sample data drawn in React
1. Workspace scaffold: root config, four empty packages, lint, test, build and typecheck scripts, LICENSE, .gitignore | model: sonnet | files: root, `packages/*/` config, `scripts/ci.mjs` | done when: `corepack pnpm run ci` runs install, lint, typecheck, test and build and passes.
2. Types, field mapping and tree builder with cycle handling | model: opus | files: `core/src/{types,tree}` | done when: unit tests cover multiple roots, orphans, duplicates, self-cycles, long cycles, dotted ids and 10,000 rows without stack overflow; it never throws on bad rows.
3. Layout: `LayoutEngine` interface over d3-flextree, both orientations, assistants beside their manager, compact stacked leaves, solid and dashed paths | model: opus | files: `core/src/layout` | done when: tests show no overlapping boxes for mixed heights in both orientations, and dotted lines do not move any node.
4. Store and controller with the measurement loop: expanded, selected, loading state, `initialDepth`, expand and collapse | model: opus | files: `core/src/{store,controller.ts,index.ts}` | done when: tests show size reports re-lay out once per batch and settle without looping.
5. Viewport: zoom, pan, pinch, fit, focus with d3-zoom | model: sonnet | files: `core/src/viewport` | done when: fit and focus math is unit tested and the DOM binding is injected.
6. Theme CSS (`kanoza-` classes, variables mapped to Bootstrap 5.3, light and dark) and fictitious sample data | model: sonnet | files: `core/src/styles`, `demos/shared` | done when: data has two roots, a dotted line, a vacancy, an assistant, a lazy branch and a 200-row set.
7. React wrapper and demo | model: sonnet | files: `packages/react`, `demos/react` | done when: the demo draws the sample data with expand, collapse, zoom and fit.

## Gate 2: all three frameworks, all features
8. Lazy load and lazy search: caching, in-flight and stale-response handling, root-to-match path merging, type-ahead, expand and centre; local search for full data | model: opus | files: `core/src/{data,search}` | done when: tests cover double expand, rejected loads, out-of-order searches, and paths that overlap loaded nodes.
9. Details model and template security: standard and configured fields, `detailTemplate` rendering with escaping | model: opus | files: `core/src/details` | done when: tests show values are escaped in text and attributes, `javascript:`/`data:` URLs are blocked in URL attributes, unknown placeholders are empty, and the flag being off never renders a custom template.
10. React UI: toolbar, search, three detail modes, bottom sheet, node states, dotted-line legend | model: sonnet | files: `packages/react`, `demos/react`, `core/src/styles` | done when: all options and events in the contract work in the React demo.
11. Shared Playwright scenarios, run against React first | model: sonnet | files: `e2e/`, `playwright.config.ts` | done when: they cover every feature above plus 200 nodes rendering under 1 s.
12. Angular wrapper and demo | model: sonnet | files: `packages/angular`, `demos/angular` | done when: ng-packagr build works and the same scenarios pass.
13. Vue wrapper and demo | model: sonnet | files: `packages/vue`, `demos/vue` | done when: build works and the same scenarios pass.

## Gate 3: release ready
14. PNG and PDF export of the whole chart, dynamically imported | model: sonnet | files: `core/src/export`, toolbar wiring in the three wrappers | done when: e2e downloads both in all demos, and the libraries are in separate chunks.
15. Accessibility (tree roles, arrow keys, visible focus, keyboard logic in core) and dark theme pass | model: sonnet | files: `core/src/{a11y,styles}`, wrapper attributes, `e2e/` | done when: keyboard scenarios pass in all demos.
16. SSR import check, clean build, package.json metadata, `pack` contents check, name check script | model: sonnet | files: `scripts/`, package.json files | done when: each built package imports in plain Node with no `window`, and each tarball holds only dist, README and LICENSE.
17. README (root and per package), demo docs | model: sonnet | files: `*.md` | done when: each framework has a working install and usage example matching the contract.

Order: 1 → 2 → 3 → 4, with 5 and 6 alongside → 7 → gate 1. Then 8 → 9 → 10 → 11 → 12 and 13 in parallel → gate 2. Then 14 → 15 → 16 → 17 → gate 3.

If a gate slips, drop in this order: compact layout, popover mode, PDF export.

# Review checklist
1. Same behaviour and option names in all three wrappers; no behaviour in a wrapper.
2. Tests, lint and build pass for every package.
3. Core has no framework imports and imports without `window`.
4. Template placeholders are escaped; `enableCustomDetails=false` never renders a custom template.
5. Orphans, duplicates and cycles produce `dataError`, not exceptions.
6. Demos show multiple roots, dotted lines, a vacancy, an assistant and lazy loading.
7. No secrets and no real employee data.
8. SOLID, as in Constraints.

Review is by diff and report only, with at most 2 fix rounds per task; anything still failing is reported.
