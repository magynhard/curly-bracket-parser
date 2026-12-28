import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);

const CurlyBracketParser = require('../src/curly-bracket-parser/curly-bracket-parser.js');
const LuckyCase = require('lucky-case');

const CircularReferenceError = require('../src/curly-bracket-parser/custom-errors/circular-reference-error.js');
const FilterAlreadyRegisteredError = require('../src/curly-bracket-parser/custom-errors/filter-already-registered-error.js');
const InvalidFilterError = require('../src/curly-bracket-parser/custom-errors/invalid-filter-error.js');
const InvalidTreeVariableStringError = require('../src/curly-bracket-parser/custom-errors/invalid-tree-variable-string-error.js');
const InvalidVariableError = require('../src/curly-bracket-parser/custom-errors/invalid-variable-error.js');
const TreeVariableNotFoundError = require('../src/curly-bracket-parser/custom-errors/tree-variable-not-found-error.js');
const UnresolvedVariablesError = require('../src/curly-bracket-parser/custom-errors/unresolved-variables-error.js');
const VariableAlreadyRegisteredError = require('../src/curly-bracket-parser/custom-errors/variable-already-registered-error.js');

function sample(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function withTempFile(content, fn) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbp-test-'));
    const file = path.join(dir, 'template.txt');
    try {
        fs.writeFileSync(file, content, 'utf8');
        return fn(file);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

beforeEach(() => {
    CurlyBracketParser.registered_filters = {};
    CurlyBracketParser.registered_default_vars = {};
});

afterEach(() => {
    CurlyBracketParser.registered_filters = {};
    CurlyBracketParser.registered_default_vars = {};
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser.getVersion', () => {
    it('returns the current library version', () => {
        const pkg = require('../package.json');
        expect(CurlyBracketParser.getVersion()).toEqual(pkg.version);
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser.variables', () => {
    it('parses a set of plain variables without filters', () => {
        const string = 'Today {{one}} person walked {{two  }} times around {{ four_four}}';
        expect(CurlyBracketParser.variables(string)).toEqual(['{{one}}', '{{two  }}', '{{ four_four}}']);
    });

    it('parses a set of plain variables with filters', () => {
        const string = 'Today {{one |snake_case}} person walked {{two| camel_case}} times around {{four_four  |  word_case}} big {{    cars  | train_case }}';
        expect(CurlyBracketParser.variables(string)).toEqual([
            '{{one |snake_case}}',
            '{{two| camel_case}}',
            '{{four_four  |  word_case}}',
            '{{    cars  | train_case }}',
        ]);
    });

    it('returns an empty array when no variables are present', () => {
        expect(CurlyBracketParser.variables('plain text without placeholders')).toEqual([]);
        expect(CurlyBracketParser.variables('')).toEqual([]);
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser.parse', () => {
    describe('plain variable parsing', () => {
        it('throws TypeError when string parameter is not a string', () => {
            expect(() => CurlyBracketParser.parse(123, {})).toThrow(TypeError);
            expect(() => CurlyBracketParser.parse(null, {})).toThrow(TypeError);
        });

        it('parses a set of plain variables without filters', () => {
            const variables = { one: 'one', two: 'Two', three: 'FURY' };
            const string = 'Today {{one}} person walked {{two}} times around {{three}}';
            expect(CurlyBracketParser.parse(string, variables)).toEqual('Today one person walked Two times around FURY');
        });

        it('parses plain variables with surrounding whitespace', () => {
            const variables = { one: 'one', two: 'Two', three: 'FURY' };
            const string = 'Today {{one }} person walked {{  two}} times around {{ three }}';
            expect(CurlyBracketParser.parse(string, variables)).toEqual('Today one person walked Two times around FURY');
        });

        it('parses plain variables with filters', () => {
            const variables = { one: 'one word case', two: 'TwoPascalCase', three: 'UPPER-DASH-CASE' };
            const string = 'Today {{one|dash_case}} person walked {{two|snake_case}} times around {{three|camel_case}}';
            expect(CurlyBracketParser.parse(string, variables)).toEqual('Today one-word-case person walked two_pascal_case times around upperDashCase');
        });

        it('parses plain variables with filters and surrounding whitespace', () => {
            const variables = { one: 'one word case', two: 'TwoPascalCase', three: 'UPPER-DASH-CASE' };
            const string = 'Today {{one|   dash_case}} person walked {{two    |   snake_case }} times around {{  three|camel_case  }}';
            expect(CurlyBracketParser.parse(string, variables)).toEqual('Today one-word-case person walked two_pascal_case times around upperDashCase');
        });

        it('preserves 0, false, and regex replacement tokens ($&, $$) safely', () => {
            expect(CurlyBracketParser.parse('count={{n}} flag={{f}} token={{t}}', { n: 0, f: false, t: '$& $$ $1' }))
                .toEqual('count=0 flag=false token=$& $$ $1');
        });
    });

    describe('use options for unresolved variables', () => {
        const variables = { one: 'one', two: 'Two', three: 'FURY' };

        it('throws UnresolvedVariablesError by default', () => {
            const string = 'Today {{one}} person walked {{two}} times around {{three}} {{four}}';
            expect(() => CurlyBracketParser.parse(string, variables)).toThrow(UnresolvedVariablesError);
        });

        it('accepts legacy string mode options ("throw", "keep", "replace")', () => {
            expect(CurlyBracketParser.parse('{{missing}}', {}, 'keep')).toEqual('{{missing}}');
            expect(CurlyBracketParser.parse('{{missing}}', {}, 'replace')).toEqual('##missing##');
            expect(() => CurlyBracketParser.parse('{{missing}}', {}, 'throw')).toThrow(UnresolvedVariablesError);
        });

        it('keeps unresolved variables when unresolved_vars is "keep"', () => {
            const string = 'Today {{one}} person walked {{two}} times around {{three}} {{four}}';
            expect(CurlyBracketParser.parse(string, variables, { unresolved_vars: 'keep' }))
                .toEqual('Today one person walked Two times around FURY {{four}}');
        });

        it('replaces unresolved variables with empty string', () => {
            const string = 'Today {{one}} person walked {{two}} times around {{three}} {{four}}';
            expect(CurlyBracketParser.parse(string, variables, { unresolved_vars: 'replace', replace_pattern: '' }))
                .toEqual('Today one person walked Two times around FURY ');
        });

        it('replaces unresolved variables with $1 pattern', () => {
            const string = 'Today {{one}} person walked {{two}} times around {{three}} {{four}}';
            expect(CurlyBracketParser.parse(string, variables, { unresolved_vars: 'replace', replace_pattern: '##$1##' }))
                .toEqual('Today one person walked Two times around FURY ##four##');
        });

        it('replaces unresolved variables with trimmed $1 and $2 pattern', () => {
            const string = 'Today {{one}} person walked {{two}} times around {{three}} {{ four | filtered }}';
            expect(CurlyBracketParser.parse(string, variables, { unresolved_vars: 'replace', replace_pattern: '##$1:$2##' }))
                .toEqual('Today one person walked Two times around FURY ##four:filtered##');
        });

        it('handles multi-pipe placeholders without crashing', () => {
            expect(() => CurlyBracketParser.parse('{{a|b|c}}', {})).toThrow(UnresolvedVariablesError);
            expect(CurlyBracketParser.parse('{{a|b|c}}', {}, { unresolved_vars: 'keep' })).toEqual('{{a|b|c}}');
            expect(CurlyBracketParser.parse('{{a|b|c}}', {}, { unresolved_vars: 'replace', replace_pattern: '##$1##' })).toEqual('{{a|b|c}}');
        });
    });

    describe('nested variables and circular reference detection', () => {
        it('expands nested variables without endless loops', () => {
            const test_map = {
                animal: 'bug',
                this_animal: 'This is a {{animal}}',
                which_animal: 'Which animal? {{this_animal}}',
            };
            expect(CurlyBracketParser.parse(test_map.animal, test_map)).toEqual('bug');
            expect(CurlyBracketParser.parse(test_map.this_animal, test_map)).toEqual('This is a bug');
            expect(CurlyBracketParser.parse(test_map.which_animal, test_map)).toEqual('Which animal? This is a bug');
        });

        it('allows the same reference multiple times in one line', () => {
            expect(CurlyBracketParser.parse(' {{ok}}+{{ok}} ', { ok: 'OK' })).toEqual(' OK+OK ');
        });

        it('allows acyclic reuse across sibling variables and uneven diamond DAGs', () => {
            expect(CurlyBracketParser.parse('{{a}} {{b}}', { a: '1', b: '{{a}}' })).toEqual('1 1');
            expect(CurlyBracketParser.parse('{{unknown}} {{outer}}', { outer: '{{inner}}', inner: 'ok' }, { unresolved_vars: 'keep' }))
                .toEqual('{{unknown}} ok');
            expect(CurlyBracketParser.parse('{{a}}', {
                a: '{{b}} {{c}}',
                b: '{{d}}',
                c: '{{e}}',
                e: '{{d}}',
                d: 'leaf',
            })).toEqual('leaf leaf');
        });

        it('expands nested tree variables, default variables, and embedded literals', () => {
            CurlyBracketParser.registerDefaultVar('ver', () => '2.0');
            expect(CurlyBracketParser.parse('{{outer}}', { outer: '{{user.name}}', user: { name: 'Alice' } })).toEqual('Alice');
            expect(CurlyBracketParser.parse('{{outer}}', { outer: 'v{{ver}}' })).toEqual('v2.0');
            expect(CurlyBracketParser.parse('{{outer}}', { outer: "{{'foo'|pascal_case}} {{3}}" })).toEqual('Foo 3');
        });

        it('applies outer filter after expanding nested variables', () => {
            expect(CurlyBracketParser.parse('{{a|pascal_case}}', { a: '{{b}}', b: 'hello_world' })).toEqual('HelloWorld');
            expect(CurlyBracketParser.parse('{{a|snake_case}}', { a: 'Hello {{myVar}}', myVar: 'WorldName' })).toEqual('hello_world_name');
            expect(() => CurlyBracketParser.parse('{{a|pascal_case}}', { a: 'Hello {{unknown}}' })).toThrow(UnresolvedVariablesError);
        });

        it('throws CircularReferenceError on direct, indirect, spaced, tree, and default-var cycles', () => {
            const circular_map = {
                callme: '{{callme}}',
                spaced: '{{ spaced }}',
                callmetoo: 'Inside {{callmetoo}} block',
                callmetoo2: 'Inside {{callmetoo2}} {{callmetoo2}} block',
                ping: '{{pong}}',
                pong: '{{ping}}',
                pointerto: '{{callme}}',
                tree: { self: '{{tree.self}}' },
            };
            expect(() => CurlyBracketParser.parse(circular_map.callme, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse(circular_map.spaced, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse(circular_map.pointerto, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse(circular_map.callmetoo, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse(circular_map.callmetoo2, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse(circular_map.ping, circular_map)).toThrow(CircularReferenceError);
            expect(() => CurlyBracketParser.parse('{{tree.self}}', circular_map)).toThrow(CircularReferenceError);

            CurlyBracketParser.registerDefaultVar('def_cycle', () => '{{def_cycle}}');
            expect(() => CurlyBracketParser.parse('{{def_cycle}}', {})).toThrow(CircularReferenceError);

            CurlyBracketParser.registerDefaultVar('cross_def', () => '{{cross_var}}');
            expect(() => CurlyBracketParser.parse('{{cross_var}}', { cross_var: '{{cross_def}}' })).toThrow(CircularReferenceError);
        });
    });

    describe('embedded variables and numeric literals', () => {
        it('embeds single and double quoted strings with and without filters', () => {
            expect(CurlyBracketParser.parse("This is a normal {{variable}} and a {{'embedded'}} one.", { variable: 'variable' }))
                .toEqual('This is a normal variable and a embedded one.');
            expect(CurlyBracketParser.parse("This is a normal {{variable}} and a {{'embedded'|pascal_case}} one.", { variable: 'variable' }))
                .toEqual('This is a normal variable and a Embedded one.');
            expect(CurlyBracketParser.parse("This is a normal {{variable}} and a {{ 'embedded'   | pascal_case  }} one.", { variable: 'variable' }))
                .toEqual('This is a normal variable and a Embedded one.');
            expect(CurlyBracketParser.parse('This is a normal {{variable}} and a {{"embedded"}} one.', { variable: 'variable' }))
                .toEqual('This is a normal variable and a embedded one.');
            expect(CurlyBracketParser.parse('This is a normal {{variable}} and a {{"embedded"|pascal_case}} one.', { variable: 'variable' }))
                .toEqual('This is a normal variable and a Embedded one.');
        });

        it('treats single unclosed quotes as unresolved rather than literal quotes', () => {
            expect(() => CurlyBracketParser.parse("{{'}}", {})).toThrow(UnresolvedVariablesError);
            expect(() => CurlyBracketParser.parse('{{"}}', {})).toThrow(UnresolvedVariablesError);
        });

        it('embeds integers, floats, underscores, and hex literals without eval()', () => {
            CurlyBracketParser.registerFilter('double', (val) => val * 2);
            expect(CurlyBracketParser.parse('Peter is {{3}} years old.')).toEqual('Peter is 3 years old.');
            expect(CurlyBracketParser.parse('Peter is {{77}} years old.')).toEqual('Peter is 77 years old.');
            expect(CurlyBracketParser.parse('Peter is {{500_000}} years old.')).toEqual('Peter is 500000 years old.');
            expect(CurlyBracketParser.parse('Peter is {{3|double}} years old.')).toEqual('Peter is 6 years old.');
            expect(CurlyBracketParser.parse('Peter is {{77|double}} years old.')).toEqual('Peter is 154 years old.');
            expect(CurlyBracketParser.parse('Peter is {{500_000|double}} years old.')).toEqual('Peter is 1000000 years old.');
            expect(CurlyBracketParser.parse('Peter is {{3.0}} years old.')).toEqual('Peter is 3 years old.');
            expect(CurlyBracketParser.parse('Peter is {{7.}} years old.')).toEqual('Peter is 7 years old.');
            expect(CurlyBracketParser.parse('Peter is {{7.5}} years old.')).toEqual('Peter is 7.5 years old.');
            expect(CurlyBracketParser.parse('Peter is {{0.8}} years old.')).toEqual('Peter is 0.8 years old.');
            expect(CurlyBracketParser.parse('Peter is {{.9}} years old.')).toEqual('Peter is 0.9 years old.');
            expect(CurlyBracketParser.parse('Peter is {{500_0.00}} years old.')).toEqual('Peter is 5000 years old.');
            expect(CurlyBracketParser.parse('Peter is {{0x111}} years old.')).toEqual('Peter is 273 years old.');
            expect(CurlyBracketParser.parse('Peter is {{0xFf}} years old.')).toEqual('Peter is 255 years old.');
        });

        it('rejects invalid numeric literals and ignores global._', () => {
            expect(() => CurlyBracketParser.parse('Peter is {{3_}} years old.')).toThrow(UnresolvedVariablesError);
            expect(() => CurlyBracketParser.parse('{{010}}', {})).toThrow(UnresolvedVariablesError);
            const prev = globalThis._;
            globalThis._ = { lodash: true };
            try {
                expect(() => CurlyBracketParser.parse('{{_}}', {})).toThrow(UnresolvedVariablesError);
            } finally {
                if (prev === undefined) {
                    delete globalThis._;
                } else {
                    globalThis._ = prev;
                }
            }
        });

        it('handles empty quoted strings and empty placeholders', () => {
            expect(CurlyBracketParser.parse("a {{''}} b", {})).toEqual('a  b');
            expect(CurlyBracketParser.parse("a {{' '}} b", {})).toEqual('a   b');
            expect(CurlyBracketParser.parse('a {{""}} b', {})).toEqual('a  b');
            expect(CurlyBracketParser.parse('a {{" "}} b', {})).toEqual('a   b');
            expect(CurlyBracketParser.parse("a {{''|pascal_case}} b", {})).toEqual('a  b');
            expect(CurlyBracketParser.parse('a {{""|pascal_case}} b', {})).toEqual('a  b');
            expect(CurlyBracketParser.parse('a {{|pascal_case}} b', {})).toEqual('a  b');
            expect(CurlyBracketParser.parse('a {{}} b', {})).toEqual('a  b');
            expect(CurlyBracketParser.parse('a {{|}} b', {})).toEqual('a  b');
        });
    });

    describe('empty variable values', () => {
        it('converts undefined, null, NaN, Infinity, and empty string to empty string', () => {
            expect(CurlyBracketParser.parse('See my {{variable}} here!', { variable: undefined })).toEqual('See my  here!');
            expect(CurlyBracketParser.parse('See my {{variable}} here!', { variable: null })).toEqual('See my  here!');
            expect(CurlyBracketParser.parse('See my {{variable}} here!', { variable: NaN })).toEqual('See my  here!');
            expect(CurlyBracketParser.parse('See my {{variable}} here!', { variable: Infinity })).toEqual('See my  here!');
            expect(CurlyBracketParser.parse('See my {{variable}} here!', { variable: '' })).toEqual('See my  here!');
        });

        it('treats undefined or null returned from default vars and custom filters as empty string (never ",")', () => {
            CurlyBracketParser.registerDefaultVar('ret_undef', () => undefined);
            CurlyBracketParser.registerDefaultVar('ret_null', () => null);
            CurlyBracketParser.registerFilter('to_undef', () => undefined);
            CurlyBracketParser.registerFilter('to_null', () => null);
            expect(CurlyBracketParser.parse('a{{ret_undef}}b{{ret_null}}c')).toEqual('abc');
            expect(CurlyBracketParser.parse('a{{x|to_undef}}b{{x|to_null}}c', { x: 'hi' })).toEqual('abc');
        });
    });

    describe('tree variables and dotted flat keys', () => {
        it('resolves valid tree variables and handles missing paths', () => {
            const variables = { var1: { sub1: { last: 'tree value' } } };
            expect(CurlyBracketParser.parse('See my {{var1.sub1.last}} here!', variables)).toEqual('See my tree value here!');
            expect(() => CurlyBracketParser.parse('See my {{does.not.exist}} here!', variables)).toThrow(UnresolvedVariablesError);
            expect(CurlyBracketParser.parse('See my {{does.not.exist}} here!', variables, { unresolved_vars: 'keep' }))
                .toEqual('See my {{does.not.exist}} here!');
            expect(() => CurlyBracketParser.parse('See my {{var1.does.not.exist}} here!', variables)).toThrow(UnresolvedVariablesError);
        });

        it('prefers a flat dotted own property over tree lookup', () => {
            expect(CurlyBracketParser.parse('{{a.b}}', { 'a.b': 'flat' })).toEqual('flat');
            expect(CurlyBracketParser.parse('{{a.b}}', { 'a.b': 'flat', a: { b: 'nested' } })).toEqual('flat');
        });

        it('handles null/undefined intermediates and Object.create(null) safely', () => {
            expect(CurlyBracketParser.parse('{{a.b}}', { a: null }, { unresolved_vars: 'keep' })).toEqual('{{a.b}}');
            expect(CurlyBracketParser.parse('{{a.b}}', { a: undefined }, { unresolved_vars: 'keep' })).toEqual('{{a.b}}');
            const nullProto = Object.create(null);
            nullProto.key = 'value';
            nullProto.nested = Object.create(null);
            nullProto.nested.leaf = 'deep';
            expect(CurlyBracketParser.parse('{{key}} {{nested.leaf}}', nullProto)).toEqual('value deep');
        });

        it('renders object tree values via String()', () => {
            const variables = { first: { second: { third: 'third value' } } };
            expect(CurlyBracketParser.parse('See my {{first.second}} here!', variables)).toEqual('See my [object Object] here!');
        });
    });

    describe('performance and ReDoS safety', () => {
        it('parses 25_000 templates below 1 second', () => {
            const variables = {};
            for (let i = 0; i < 250; ++i) {
                variables['variable.key.performance.test' + i] = sample([1, 'one', false, null, '{{sub_variable}}', "{{'SomeString'|snake_case}}"]);
            }
            const begin = Date.now();
            for (let i = 0; i < 25_000; ++i) {
                const template = sample(['{{variable}}', '', '0', "{{'SomeString'|dash_case}}"]);
                CurlyBracketParser.parse(template, variables, { unresolved_vars: 'replace' });
            }
            const duration_ms = Date.now() - begin;
            expect(duration_ms).toBeLessThan(1000);
        });

        it('avoids catastrophic backtracking in _isTreeVariableString and decodedVariables', () => {
            const t1 = Date.now();
            expect(CurlyBracketParser._isTreeVariableString('a' + '.aa'.repeat(30) + '.')).toEqual(false);
            expect(Date.now() - t1).toBeLessThan(50);

            const t2 = Date.now();
            expect(CurlyBracketParser.decodedVariables('{{' + 'a'.repeat(30000))).toEqual([]);
            expect(Date.now() - t2).toBeLessThan(50);
        });
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser.parseFile & parseFileWrite', () => {
    it('parses file contents without modifying the source file', () => {
        const variables = { one: 'one word case', two: 'TwoPascalCase', three: 'UPPER-DASH-CASE' };
        const source = 'Today {{one|   dash_case}} person walked {{two    |   snake_case }} times around {{  three|camel_case  }}';
        withTempFile(source, (file) => {
            const parsed = CurlyBracketParser.parseFile(file, variables);
            expect(parsed).toEqual('Today one-word-case person walked two_pascal_case times around upperDashCase');
            expect(fs.readFileSync(file, 'utf8')).toEqual(source);
        });
    });

    it('writes parsed content back with parseFileWrite without mutating options', () => {
        const variables = { one: 'one', two: 'Two', three: 'FURY' };
        const source = 'Today {{one}} person walked {{two}} times around {{three}}';
        const options = { unresolved_vars: 'throw' };
        withTempFile(source, (file) => {
            const parsed = CurlyBracketParser.parseFileWrite(file, variables, options);
            expect(parsed).toEqual('Today one person walked Two times around FURY');
            expect(fs.readFileSync(file, 'utf8')).toEqual(parsed);
            expect(options.write).toBeUndefined();
        });
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser filters', () => {
    it('registers and runs custom filters', () => {
        CurlyBracketParser.registerFilter('duplicate', (str) => str + '' + str);
        expect(CurlyBracketParser.validFilters()).toContain('duplicate');
        expect(CurlyBracketParser.processFilter('duplicate', 'hooray')).toEqual('hoorayhooray');

        CurlyBracketParser.registerFilter('snake_cake', (str) => LuckyCase.toSnakeCase(str));
        expect(CurlyBracketParser.processFilter('snake_cake', 'TheSaladTastesSour')).toEqual('the_salad_tastes_sour');
    });

    it('throws FilterAlreadyRegisteredError by default for custom and default filters', () => {
        expect(() => CurlyBracketParser.registerFilter('SNAKE_CASE', (s) => s)).toThrow(FilterAlreadyRegisteredError);
        expect(() => CurlyBracketParser.registerFilter('snake_case', (s) => s)).toThrow(FilterAlreadyRegisteredError);
        CurlyBracketParser.registerFilter('my_second', (s) => s);
        expect(() => CurlyBracketParser.registerFilter('my_second', (s) => s)).toThrow(FilterAlreadyRegisteredError);
    });

    it('keeps existing filter silently when raise_on_exist is false', () => {
        CurlyBracketParser.registerFilter('double', (s) => s + s);
        expect(() => CurlyBracketParser.registerFilter('double', (s) => s + '!' + s, { raise_on_exist: false })).not.toThrow();
        expect(CurlyBracketParser.parse('{{x|double}}', { x: 'hi' })).toEqual('hihi');
    });

    it('overwrites custom and default filters when overwrite is true without duplicates in validFilters()', () => {
        CurlyBracketParser.registerFilter('double', (s) => s + s);
        CurlyBracketParser.registerFilter('double', (s) => s + '!' + s, { overwrite: true });
        expect(CurlyBracketParser.parse('{{x|double}}', { x: 'hi' })).toEqual('hi!hi');

        CurlyBracketParser.registerFilter('snake_case', () => 'CUSTOM', { overwrite: true });
        expect(CurlyBracketParser.parse('{{x|snake_case}}', { x: 'HelloWorld' })).toEqual('CUSTOM');
        const matches = CurlyBracketParser.validFilters().filter((f) => f === 'snake_case');
        expect(matches.length).toEqual(1);
    });

    it('throws TypeError for non-function filter callbacks', () => {
        expect(() => CurlyBracketParser.registerFilter('bad', 'not-a-fn')).toThrow(TypeError);
    });

    it('unregisters custom filters via unregisterFilter', () => {
        CurlyBracketParser.registerFilter('temp', (s) => s);
        expect(CurlyBracketParser.unregisterFilter('temp')).toEqual(true);
        expect(CurlyBracketParser.unregisterFilter('temp')).toEqual(false);
        expect(CurlyBracketParser.unregisterFilter('toString')).toEqual(false);
    });

    it('matches case-insensitively in isValidFilter and avoids Object.prototype collisions', () => {
        expect(CurlyBracketParser.isValidFilter('snake_case')).toEqual(true);
        expect(CurlyBracketParser.isValidFilter('Snake_Case')).toEqual(true);
        expect(CurlyBracketParser.processFilter('Snake_Case', 'HelloWorld')).toEqual('hello_world');
        expect(() => CurlyBracketParser.registerFilter('Snake_Case', (s) => s)).toThrow(FilterAlreadyRegisteredError);
        expect(() => CurlyBracketParser.processFilter('unknown_filter', 'x')).toThrow(InvalidFilterError);
        expect(() => CurlyBracketParser.processFilter('toString', 'x')).toThrow(InvalidFilterError);
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser default variables', () => {
    it('registers, checks, processes, and unregisters default variables', () => {
        CurlyBracketParser.registerDefaultVar('my_default', () => 'MySuperValue');
        expect(CurlyBracketParser.registeredDefaultVars()).toContain('my_default');
        expect(CurlyBracketParser.isRegisteredDefaultVar('my_default')).toEqual(true);
        expect(CurlyBracketParser.processDefaultVar('my_default')).toEqual('MySuperValue');
        expect(CurlyBracketParser.parse('Some{{my_default}}Good')).toEqual('SomeMySuperValueGood');
        expect(CurlyBracketParser.parse('Some{{my_default}}Good', { my_default: 'Overwritten' })).toEqual('SomeOverwrittenGood');
        expect(CurlyBracketParser.unregisterDefaultVar('my_default')).toEqual(true);
        expect(CurlyBracketParser.unregisterDefaultVar('my_default')).toEqual(false);
        expect(CurlyBracketParser.registeredDefaultVars()).not.toContain('my_default');
    });

    it('throws VariableAlreadyRegisteredError on duplicate default var including {} and null options', () => {
        CurlyBracketParser.registerDefaultVar('dup', () => 'v1');
        expect(() => CurlyBracketParser.registerDefaultVar('dup', () => 'v2')).toThrow(VariableAlreadyRegisteredError);
        expect(() => CurlyBracketParser.registerDefaultVar('dup', () => 'v2', {})).toThrow(VariableAlreadyRegisteredError);
        expect(() => CurlyBracketParser.registerDefaultVar('dup', () => 'v2', null)).toThrow(VariableAlreadyRegisteredError);
        expect(CurlyBracketParser.processDefaultVar('dup')).toEqual('v1');
    });

    it('overwrites default variable when overwrite is true', () => {
        CurlyBracketParser.registerDefaultVar('ov', () => 'v1');
        CurlyBracketParser.registerDefaultVar('ov', () => 'v2', { overwrite: true });
        expect(CurlyBracketParser.parse('{{ov}}')).toEqual('v2');
    });

    it('throws TypeError for non-function default var callbacks and guards Object.prototype', () => {
        expect(() => CurlyBracketParser.registerDefaultVar('bad', 42)).toThrow(TypeError);
        expect(() => CurlyBracketParser.processDefaultVar('toString')).toThrow(InvalidVariableError);
        expect(CurlyBracketParser.unregisterDefaultVar('toString')).toEqual(false);
        expect(CurlyBracketParser.isRegisteredDefaultVar('toString')).toEqual(false);
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser.decodedVariables & decodeVariable', () => {
    it('decodes variables with and without filters', () => {
        const string = 'This is my {{var1}} super string, containing {{count|filter_some}} variables and a lot of {{fun}}';
        const decoded = CurlyBracketParser.decodedVariables(string);
        expect(decoded.map((e) => e.name)).toEqual(['var1', 'count', 'fun']);
        expect(decoded.map((e) => e.filter)).toEqual([null, 'filter_some', null]);
        expect(CurlyBracketParser.decodeVariable('{{var_name|filter_name}}')).toEqual({ name: 'var_name', filter: 'filter_name' });
        expect(CurlyBracketParser.decodeVariable('plain text')).toBeUndefined();
    });
});

//----------------------------------------------------------------------------------------------------

describe('CurlyBracketParser tree helpers', () => {
    it('detects valid and invalid tree variable strings', () => {
        ['this.is.valid', '1this8.8is8.8valid8', 'lökijThis8._is8.8valid8_', '_Thisss8.is.valid'].forEach((val) => {
            expect(CurlyBracketParser._isTreeVariableString(val)).toEqual(true);
        });
        ['this_is_not_a_tree', 'this.has.two..dots', '.dot.at.the.beginning', 'dot.at.the.end.', '.dot.at.the.end.and.begin.', '..', '...', '.'].forEach((val) => {
            expect(CurlyBracketParser._isTreeVariableString(val)).toEqual(false);
            expect(() => CurlyBracketParser._isTreeVariableString(val, { throw_error_on_false: true }))
                .toThrow(InvalidTreeVariableStringError);
        });
    });

    it('extracts existing tree variables and throws TreeVariableNotFoundError for missing ones', () => {
        const values = [
            sample([1, 'one', false, null, '{{sub_variable}}', "{{'SomeString'|snake_case}}"]),
            sample([1, 'one', false, null, '{{sub_variable}}', "{{'SomeString'|snake_case}}"]),
            sample([1, 'one', false, null, '{{sub_variable}}', "{{'SomeString'|snake_case}}"]),
        ];
        const variables = { test: { one: values[0], two: values[1], three: values[2] } };
        const keys = ['test.one', 'test.two', 'test.three'];
        for (let i = 0; i < 3; ++i) {
            expect(CurlyBracketParser._extractTreeVariable(variables, keys[i])).toEqual(values[i]);
        }
        ['test.four', 'test.five', 'test.six'].forEach((missing) => {
            expect(() => CurlyBracketParser._extractTreeVariable(variables, missing)).toThrow(TreeVariableNotFoundError);
        });
    });
});
