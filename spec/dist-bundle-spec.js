import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

const distDir = path.resolve(process.cwd(), 'dist');
const typifierDistPath = path.resolve(process.cwd(), 'node_modules/typifier/dist/typifier.js');

function createMockXHR(routes) {
    return class MockXMLHttpRequest {
        constructor() {
            this.status = 0;
            this.statusText = '';
            this.responseText = '';
            this.onload = null;
            this.onerror = null;
            this._url = '';
            this._async = false;
        }

        open(_method, url, isAsync) {
            this._url = url;
            this._async = Boolean(isAsync);
        }

        send() {
            const route = routes[this._url];
            if (!route) {
                this.status = 404;
                this.statusText = 'Not Found';
                if (this._async && typeof this.onload === 'function') {
                    this.onload();
                }
                return;
            }
            if (route.error) {
                if (this._async && typeof this.onerror === 'function') {
                    this.onerror(new Error('Network error'));
                }
                return;
            }
            this.status = route.status ?? 200;
            this.statusText = route.statusText ?? 'OK';
            this.responseText = route.body ?? '';
            if (this._async && typeof this.onload === 'function') {
                this.onload();
            }
        }
    };
}

function loadBrowserBuild(fileName, { withStandaloneTypifier = false, routes = {} } = {}) {
    const code = fs.readFileSync(path.join(distDir, fileName), 'utf8');
    const context = {
        console,
        XMLHttpRequest: createMockXHR(routes),
    };
    vm.createContext(context);
    if (withStandaloneTypifier) {
        const typifierCode = fs.readFileSync(typifierDistPath, 'utf8');
        vm.runInContext(typifierCode, context, { filename: 'typifier.js' });
    }
    vm.runInContext(code, context, { filename: fileName });
    const api = vm.runInContext(`({
        CurlyBracketParser,
        CircularReferenceError,
        FileNotRetrievedError,
        TreeVariableNotFoundError,
        UnresolvedVariablesError,
        typeofFile: typeof File,
        typeofLuckyCase: typeof LuckyCase,
        typeofTypifier: typeof Typifier,
        arrayEnumProps: Object.keys(Array.prototype),
        stringEnumProps: Object.keys(String.prototype),
    })`, context);
    return { code, ...api };
}

const allBuilds = [
    { name: 'curly-bracket-parser.js', bundled: false },
    { name: 'curly-bracket-parser.min.js', bundled: false },
    { name: 'curly-bracket-parser.bundle.js', bundled: true },
    { name: 'curly-bracket-parser.bundle.min.js', bundled: true },
];

describe('dist browser bundles', () => {
    for (const build of allBuilds) {
        describe(build.name, () => {
            const routes = {
                '/ajax/text.txt': { body: 'Today {{one}} person walked {{two}} times around {{three}}' },
                '/ajax/text.json': { body: '{ "key": "Today {{one}} person walked {{two}} times around {{three}}" }' },
                '/ajax/spaces.txt': { body: 'Today {{one }} person walked {{  two}} times around {{ three }}' },
                '/ajax/filters.txt': { body: 'Today {{one|dash_case}} person walked {{two|snake_case}} times around {{three|camel_case}}' },
                '/ajax/network-error.txt': { error: true },
            };

            it('has matching @version header, zero Babel helpers, and zero ruby-nice pollution', () => {
                const env = loadBrowserBuild(build.name, { withStandaloneTypifier: !build.bundled, routes });
                expect(env.code).toContain(`@version ${pkg.version}`);
                expect(env.CurlyBracketParser.getVersion()).toEqual(pkg.version);
                expect(env.code).not.toContain('_classCallCheck');
                expect(env.code).not.toContain('_createClass');
                expect(env.typeofFile).toEqual('undefined');
                expect(env.arrayEnumProps).toEqual([]);
                expect(env.stringEnumProps).toEqual([]);
                expect(env.typeofTypifier).toEqual('function');
                expect(env.typeofLuckyCase).toEqual(build.bundled ? 'function' : 'undefined');
            });

            it('throws real CircularReferenceError and preserves instanceof TreeVariableNotFoundError', () => {
                const env = loadBrowserBuild(build.name, { withStandaloneTypifier: !build.bundled, routes });
                let caughtCircular = null;
                try {
                    env.CurlyBracketParser.parse('{{a}}', { a: '{{a}}' });
                } catch (e) {
                    caughtCircular = e;
                }
                expect(caughtCircular).toBeInstanceOf(env.CircularReferenceError);

                let caughtMissingTree = null;
                try {
                    env.CurlyBracketParser._extractTreeVariable({ a: {} }, 'a.missing');
                } catch (e) {
                    caughtMissingTree = e;
                }
                expect(caughtMissingTree).toBeInstanceOf(env.TreeVariableNotFoundError);

                // Missing tree var in parse() must remain unresolved (not crash with TreeVariableNotFoundError)
                expect(env.CurlyBracketParser.parse('{{a.missing}}', { a: {} }, { unresolved_vars: 'keep' })).toEqual('{{a.missing}}');
            });

            it('supports sync and async parseFile, 404/network errors, and rejects parseFileWrite in browser', () => {
                const env = loadBrowserBuild(build.name, { withStandaloneTypifier: !build.bundled, routes });
                const variables = { one: 'one', two: 'Two', three: 'FURY' };

                expect(env.CurlyBracketParser.parseFile('/ajax/text.txt', variables))
                    .toEqual('Today one person walked Two times around FURY');
                expect(env.CurlyBracketParser.parseFile('/ajax/text.json', variables))
                    .toEqual('{ "key": "Today one person walked Two times around FURY" }');
                expect(env.CurlyBracketParser.parseFile('/ajax/spaces.txt', variables))
                    .toEqual('Today one person walked Two times around FURY');

                if (build.bundled) {
                    const filterVars = { one: 'one word case', two: 'TwoPascalCase', three: 'UPPER-DASH-CASE' };
                    expect(env.CurlyBracketParser.parseFile('/ajax/filters.txt', filterVars))
                        .toEqual('Today one-word-case person walked two_pascal_case times around upperDashCase');
                }

                // sync 404 -> FileNotRetrievedError
                let syncErr = null;
                try {
                    env.CurlyBracketParser.parseFile('/ajax/missing.txt', variables);
                } catch (e) {
                    syncErr = e;
                }
                expect(syncErr).toBeInstanceOf(env.FileNotRetrievedError);

                // async 200 -> returns null and calls success
                let asyncResult = null;
                const ret = env.CurlyBracketParser.parseFile('/ajax/text.txt', variables, {
                    success: (parsed) => { asyncResult = parsed; },
                });
                expect(ret).toBeNull();
                expect(asyncResult).toEqual('Today one person walked Two times around FURY');

                // async 404 -> FileNotRetrievedError
                let async404Err = null;
                try {
                    env.CurlyBracketParser.parseFile('/ajax/missing.txt', variables, { success: () => {} });
                } catch (e) {
                    async404Err = e;
                }
                expect(async404Err).toBeInstanceOf(env.FileNotRetrievedError);

                // async network error -> FileNotRetrievedError
                let asyncNetErr = null;
                try {
                    env.CurlyBracketParser.parseFile('/ajax/network-error.txt', variables, { success: () => {} });
                } catch (e) {
                    asyncNetErr = e;
                }
                expect(asyncNetErr).toBeInstanceOf(env.FileNotRetrievedError);

                // parseFileWrite throws Error in browser (with variables properly defined!)
                expect(() => env.CurlyBracketParser.parseFileWrite('/ajax/text.txt', variables)).toThrow();
            });
        });
    }
});
