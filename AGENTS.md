# TabAttack

Browser extension for managing tabs. Targets both Chrome and Firefox.

## Tooling

- **Package manager**: `pnpm`. Use `pnpm install`, `pnpm remove`, `pnpm exec tsc`, `pnpm run <script>`.
- **Bundler**: Vite with vanilla-extract (`vite.config.ts`) (see `bundle` script in package.json)
- **Type checking**: `pnpm exec tsc`
- **Tests**: `pnpm test` (Vitest)
- **Dev server**: `pnpm start`

Do NOT run the formatter (`dprint` and/or `fmt`) because it will invalidate your file cache. Also don't run the `bundle` script, because I am running the dev server in the background.

## Code style

- Use `type` imports (`import type { ... }`) due to `verbatimModuleSyntax`

## Drag and drop (Native HTML5 Drag and Drop)

Uses native HTML5 Drag and Drop APIs (`draggable`, `dataTransfer`, `onDragOver`, `onDrop`) for seamless single-window and cross-window drag and drop.

### Architecture

- **Tabs**: draggable with MIME type `application/x-tabattack-tabs` transferring `{ tabIds, sourceWindowId }`. Single-tab and multi-selected tabs are bundled together.
- **Active Window**: Each `Tab` renders drop indicators (top/bottom) and computes the target insertion index accounting for reversed list rendering. Empty window container handles drop at index 0.
- **Cross-Window**: Full support for dragging tabs across separate extension windows/pages via `dataTransfer`.

### State management

State lives in `TabStore` with voltai (https://valtio.dev/docs/), not React state.

- **Why external store**: The browser API (`chrome.tabs` and `chrome.windows` events) is the single source of truth and fires async state changes outside React's lifecycle.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
