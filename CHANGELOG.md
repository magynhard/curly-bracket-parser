# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] - 2026-12-28

### Added

- `CurlyBracketParser.unregisterFilter(name)` to remove registered custom filters (returning `boolean`).
- `overwrite: true` option on `CurlyBracketParser.registerFilter` (mirroring `registerDefaultVar`), plus working `raise_on_exist: false` idempotent registration.
- Optional TypeScript definitions in `src/curly-bracket-parser/curly-bracket-parser.d.ts` and all 9 `src/curly-bracket-parser/custom-errors/*.d.ts` files, wired via `types` and `exports["."].types` in `package.json`, with automated checks via `yarn typecheck` (`spec/types/`).
- Isolated `vm` browser bundle tests in `spec/dist-bundle-spec.js` covering all 4 `dist/` builds (sync/async `XMLHttpRequest`, 404/network errors, `CircularReferenceError`, `TreeVariableNotFoundError`, `parseFileWrite`, zero Babel helpers, zero `ruby-nice` globals).
- Complete JSDoc documentation with runnable JavaScript `@example` blocks across all public methods and regenerated `doc/curly-bracket-parser.jsdoc.md`.
- Project logo in `doc/_assets/` (`logo.png` and `logo.svg`) centered in `README.md`.

### Changed

- **Breaking:** Removed the unused `ruby-nice` dependency from `package.json`, `curly-bracket-parser.js`, and the browser bundle (eliminating `Array.prototype`/`String.prototype` pollution and the global `File` shadowing hazard in browsers).
- Updated dependencies `lucky-case` to `^1.2.0` and `typifier` to `^0.3.0`.
- Replaced Babel 6 + UglifyJS bundling with programmatic Terser (`ecma: 2018`, `keep_classnames: true`) in `scripts/build.js`, with separate `yarn build` (no version bump) and `yarn build:release` (`--bump`) scripts.
- Migrated tests from Jasmine / broken `jasmine-browser-runner` + `chromedriver` to Vitest (`vitest.config.mjs`), running Node, CJS/ESM import, and isolated browser bundle specs cleanly without `git stash` hacks.
- Replaced raw string `throw`s in `parseFileWrite`, `registerFilter`, and `registerDefaultVar` with proper `Error` / `TypeError` instances (and `parse()` string validation with `TypeError`).
- Removed `eval()` and `Typifier.isNumberString()` from embedded numeric literal parsing in favor of a strict regex + `Number(name.replace(/_/g, ''))` (fixing strict browser CSP compatibility and `global._` collisions).
- Cleaned up `package.json` `exports` (`./*`) and added both minified bundles and `CHANGELOG.md` to `files`; removed stray empty `src/typifier/` directory.

### Fixed

- Added missing `circular-reference-error.js` to both browser builds (`default` and `bundle`), fixing `ReferenceError: CircularReferenceError is not defined` in browsers.
- Preserved ES6 `class extends Error` via Terser so `instanceof TreeVariableNotFoundError` and all other custom errors work properly in minified browser bundles (previously broken by Babel 6).
- Replaced flawed positional `seen` loop in `parse()` with single-pass recursive per-variable expansion tracking an `active_vars` call-stack `Set`:
  - Fixed false-positive `CircularReferenceError` on acyclic re-uses (`{{a}} {{b}}` with `b: '{{a}}'`), uneven diamond DAGs, and `unresolved_vars: 'keep'`/`'replace'` alongside nested variables.
  - Fixed early loop termination when variables expand to tree variables, default variables, or embedded literals.
  - Fixed filter + nested variable ordering so inner variables expand before outer filters run (throwing `UnresolvedVariablesError` before filtering when `unresolved_vars: 'throw'`).
- Fixed flat dotted keys (e.g. `{ 'a.b': 'flat' }`) throwing `TreeVariableNotFoundError` by checking own properties before tree lookup.
- Fixed multi-pipe placeholders (`{{a|b|c}}`) crashing with `TypeError`.
- Fixed default variables and custom filters returning `undefined` outputting `","` and returning `null` throwing `UnresolvedVariablesError` (now normalized to `''`).
- Fixed exponential ReDoS in `_isTreeVariableString` and quadratic ReDoS in `VARIABLE_DECODER_REGEX`.
- Fixed `Object.prototype` collisions (e.g. `'toString'`) in `processFilter`, `processDefaultVar`, `unregisterDefaultVar`, and `isRegisteredDefaultVar`.
- Fixed `registerDefaultVar` copy-paste `default_options` bug where passing `{}` or `null` silently overwrote existing default variables.
- Fixed `registerFilter` ignoring `options.raise_on_exist` and deduplicated `validFilters()`.
- Fixed `isValidFilter` case-sensitivity mismatch against `processFilter` (e.g. `isValidFilter('Snake_Case')`).
- Fixed `CurlyBracketParser.variables('plain text')` throwing `TypeError` instead of returning `[]`.
- Fixed `_extractTreeVariable` / `_hasTreeProperty` crashing on `null`/`undefined` intermediates and `Object.create(null)`.
- Fixed single unclosed quote literals (`{{'}}`, `{{"}}`) resolving as literal quotes instead of remaining unresolved.
- Fixed `replace_pattern` leaving surrounding spaces untrimmed (`## four : filtered ##` → `##four:filtered##`).
- Fixed `parseFileWrite` mutating the caller's `options` object.
- Added `request.onerror` handling to async `XMLHttpRequest` in `parseFile` and made `_runByNode()` return a boolean.
- Fixed `scripts/doc.js` to run `execFileSync` cleanly with non-zero exit on failure.
- Fixed broken browser `parseFileWrite` spec (undeclared `variables`), undeclared global `keys` in `spec/curly-bracket-parser-spec.js`, and `README.md` typos.

[1.4.0]: https://github.com/magynhard/curly-bracket-parser/compare/1.3.5...1.4.0
