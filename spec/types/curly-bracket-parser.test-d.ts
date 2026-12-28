import CurlyBracketParser = require('../../src/curly-bracket-parser/curly-bracket-parser');
import CircularReferenceError = require('../../src/curly-bracket-parser/custom-errors/circular-reference-error');
import FileNotRetrievedError = require('../../src/curly-bracket-parser/custom-errors/file-not-retrieved-error');
import FilterAlreadyRegisteredError = require('../../src/curly-bracket-parser/custom-errors/filter-already-registered-error');
import InvalidFilterError = require('../../src/curly-bracket-parser/custom-errors/invalid-filter-error');
import InvalidTreeVariableStringError = require('../../src/curly-bracket-parser/custom-errors/invalid-tree-variable-string-error');
import InvalidVariableError = require('../../src/curly-bracket-parser/custom-errors/invalid-variable-error');
import TreeVariableNotFoundError = require('../../src/curly-bracket-parser/custom-errors/tree-variable-not-found-error');
import UnresolvedVariablesError = require('../../src/curly-bracket-parser/custom-errors/unresolved-variables-error');
import VariableAlreadyRegisteredError = require('../../src/curly-bracket-parser/custom-errors/variable-already-registered-error');

const version: string = CurlyBracketParser.getVersion();
const parsed1: string = CurlyBracketParser.parse('Hello {{name}}', { name: 'World' });
const parsed2: string = CurlyBracketParser.parse('Hello {{name}}', null, { unresolved_vars: 'keep', replace_pattern: '##$1##' });
const parsed3: string = CurlyBracketParser.parse('Hello {{name}}', {}, 'replace');

const file1: string | null = CurlyBracketParser.parseFile('./a.txt', { name: 'World' }, { success: (p: string) => p.length });
const file2: string = CurlyBracketParser.parseFileWrite('./a.txt', { name: 'World' }, { unresolved_vars: 'keep' });

CurlyBracketParser.registerFilter('upper', (v) => String(v).toUpperCase(), { raise_on_exist: false, overwrite: true });
const removedFilter: boolean = CurlyBracketParser.unregisterFilter('upper');
const filtered: any = CurlyBracketParser.processFilter('snake_case', 'HelloWorld');
const filters: string[] = CurlyBracketParser.validFilters();
const validFilter: boolean = CurlyBracketParser.isValidFilter('Snake_Case');

const defFn: () => any = CurlyBracketParser.registerDefaultVar('ver', () => '1.0.0', { overwrite: true });
const defVal: any = CurlyBracketParser.processDefaultVar('ver');
const removedVar: boolean = CurlyBracketParser.unregisterDefaultVar('ver');
const defVars: string[] = CurlyBracketParser.registeredDefaultVars();
const isReg: boolean = CurlyBracketParser.isRegisteredDefaultVar('ver');

const decoded: CurlyBracketParser.DecodedVariable | undefined = CurlyBracketParser.decodeVariable('{{a|b}}');
const decodedAll: CurlyBracketParser.DecodedVariable[] = CurlyBracketParser.decodedVariables('{{a|b}}');
const rawVars: string[] = CurlyBracketParser.variables('{{a}}');
const hasAny: boolean = CurlyBracketParser.isAnyVariableIncluded('{{a}}');
const hasOne: boolean = CurlyBracketParser.includesOneVariableOf(['a'], '{{a}}');

const errInstances: Error[] = [
    new CircularReferenceError('c'),
    new FileNotRetrievedError('f'),
    new FilterAlreadyRegisteredError('fa'),
    new InvalidFilterError('if'),
    new InvalidTreeVariableStringError('it'),
    new InvalidVariableError('iv'),
    new TreeVariableNotFoundError('tv'),
    new UnresolvedVariablesError('uv'),
    new VariableAlreadyRegisteredError('va'),
];

// Negative type checks
// @ts-expect-error string argument must be a string
CurlyBracketParser.parse(123);
// @ts-expect-error invalid unresolved_vars mode
CurlyBracketParser.parse('{{a}}', {}, { unresolved_vars: 'ignore' });
// @ts-expect-error invalid legacy mode string
CurlyBracketParser.parse('{{a}}', {}, 'ignore');
// @ts-expect-error internal _version must not be exposed on public declaration
CurlyBracketParser._version;

void [version, parsed1, parsed2, parsed3, file1, file2, removedFilter, filtered, filters, validFilter, defFn, defVal, removedVar, defVars, isReg, decoded, decodedAll, rawVars, hasAny, hasOne, errInstances];
