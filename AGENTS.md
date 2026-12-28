# AGENTS.md

## Setup And Checks

- This repository uses Yarn v1 (`yarn.lock`). Install dependencies with `yarn install`.
- Run all specs (Node, CJS/ESM imports, and isolated `vm` browser bundles) with `yarn test` (Vitest, configured via `vitest.config.mjs` matching `spec/**/*-spec.{js,cjs,mjs}`).
- Run tests in watch mode with `yarn test:watch`.
- Validate the optional TypeScript definitions with `yarn typecheck`.
- No lint or formatter scripts are configured.

## Architecture And Conventions

- `src/curly-bracket-parser/curly-bracket-parser.js` is the main CommonJS implementation; 9 custom error classes live in `src/curly-bracket-parser/custom-errors/*.js`.
- Optional TypeScript declarations live alongside the source (`curly-bracket-parser.d.ts` and `custom-errors/*.d.ts`). Type tests live in `spec/types/`.
- `parse()` uses single-pass recursive per-variable expansion (`_parseRecursive`) with a per-branch `active_vars` `Set` for cycle detection; inner variables expand before outer filters run.
- Do not reintroduce `eval()` or `ruby-nice`. Number literals are validated with `_isNumberLiteral` + `Number(...)`.
- Preserve `//<!-- MODULE -->//` and `//<!-- /MODULE -->//` markers (and `//<!-- DOC -->//` if added); `scripts/build.js` strips those blocks when assembling browser bundles.

## Generated And Release Files

- `yarn build` bundles and minifies all 4 `dist/` files with Terser (`ecma: 2018`, `keep_classnames: true`) without bumping the version.
- `yarn build:release` runs `node scripts/build.js --bump`: increments patch version in `package.json` and `CurlyBracketParser._version`, then rebuilds `dist/`.
- `yarn doc` regenerates `doc/curly-bracket-parser.jsdoc.md` synchronously via `execFileSync`.
