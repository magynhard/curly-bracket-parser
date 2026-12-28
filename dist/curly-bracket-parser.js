/**
 * curly-bracket-parser
 *
 * Simple parser to replace variables inside templates/strings and files
 *
 * @version 1.4.0
 * @date 2026-12-28T16:15:43.173Z
 * @link https://github.com/magynhard/curly-bracket-parser
 * @author Matthäus J. N. Beyrle
 * @copyright Matthäus J. N. Beyrle
 */

/**
 * CurlyBracketParser
 *
 * Parse variables with curly brackets within templates/strings or files.
 * Use filters for special cases.
 */
class CurlyBracketParser {
    /**
     * Get the version of the used library.
     *
     * @example
     * CurlyBracketParser.getVersion(); // => "1.4.0"
     *
     * @returns {string}
     */
    static getVersion() {
        const self = CurlyBracketParser;
        return self._version;
    }

    /**
     * Parse given string and replace the included variables by the given variables.
     *
     * Variable values of type `null`, `undefined`, `NaN`, or `Infinity` are processed as empty strings.
     * Nested variables are expanded recursively before applying any outer filter.
     *
     * @example
     * CurlyBracketParser.parse('Hello {{name}}!', { name: 'World' }); // => "Hello World!"
     *
     * @example
     * CurlyBracketParser.parse('{{item|snake_case}}', { item: 'MegaSuperItem' }); // => "mega_super_item"
     *
     * @example
     * CurlyBracketParser.parse('Hello {{missing}}', {}, { unresolved_vars: 'keep' }); // => "Hello {{missing}}"
     *
     * @example
     * CurlyBracketParser.parse('Hello {{missing|upper}}', {}, { unresolved_vars: 'replace', replace_pattern: '##$1:$2##' }); // => "Hello ##missing:upper##"
     *
     * @param {string} string template string to parse
     * @param {Object<string, *>} [variables={}] map of variable names (or nested objects) to values
     * @param {Object|'throw'|'keep'|'replace'} [options={ unresolved_vars: 'throw', replace_pattern: '##$1##' }] parse options (or mode string for backward compatibility)
     * @param {('throw'|'keep'|'replace')} [options.unresolved_vars='throw'] define how to act when unresolved variables remain
     * @param {string} [options.replace_pattern='##$1##'] pattern used when `unresolved_vars` is `'replace'` (`$1` = var name, `$2` = filter)
     * @throws {TypeError} if `string` is not a string
     * @throws {CircularReferenceError} if variable references form a cycle
     * @throws {UnresolvedVariablesError} if `unresolved_vars` is `'throw'` and variables remain unresolved
     * @returns {string} parsed string
     */
    static parse(string, variables = {}, options = { unresolved_vars: 'throw', replace_pattern: '##$1##' }) {
        const self = CurlyBracketParser;
        if (!Typifier.isString(string)) {
            throw new TypeError(`Given parameter 'string' must be of type 'string'! It is of type ${Typifier.getType(string)}: ${string}\n`);
        }
        const opts = Object.assign(
            { unresolved_vars: 'throw', replace_pattern: '##$1##' },
            typeof options === 'string' ? { unresolved_vars: options } : (options || {})
        );
        variables = variables || {};

        if (!self.isAnyVariableIncluded(string)) {
            return string;
        }

        let result_string = self._parseRecursive(string, variables, opts, new Set());

        switch (opts.unresolved_vars) {
            case 'throw':
                if (self.isAnyVariableIncluded(result_string)) {
                    throw new UnresolvedVariablesError(`There are unresolved variables in the given string: ${self.variables(result_string)}`);
                }
                break;
            case 'replace': {
                const decoder = /^{{([^{}\|]*)(?:\|([^{}\|]*))?}}$/s;
                result_string = result_string.replace(new RegExp(self.VARIABLE_REGEX.source, 'gs'), (match) => {
                    const dm = decoder.exec(match);
                    if (!dm) {
                        return match;
                    }
                    const var_name = dm[1].trim();
                    const filter_name = dm[2] !== undefined ? dm[2].trim() : '';
                    return opts.replace_pattern.replace(/\$1|\$2/g, (token) => (token === '$1' ? var_name : filter_name));
                });
                break;
            }
        }
        return result_string;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Parse given file content and replace the included variables by the given variables.
     *
     * In Node.js, reads the file synchronously from the filesystem (and writes back when `options.write` is `true`).
     * In a browser, issues an `XMLHttpRequest` `GET` request (synchronous unless `options.success` callback is provided).
     *
     * @example
     * // Node.js
     * CurlyBracketParser.parseFile('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
     *
     * @example
     * // Browser (async)
     * CurlyBracketParser.parseFile('/template.txt', { title: 'Welcome' }, {
     *     success: (parsed) => console.log(parsed)
     * }); // => null
     *
     * @param {string} path path or URL to file to parse
     * @param {Object<string, *>} [variables={}] map of variable names to values
     * @param {Object|'throw'|'keep'|'replace'} [options] parse and file options
     * @param {('throw'|'keep'|'replace')} [options.unresolved_vars='throw'] define how to act when unresolved variables remain
     * @param {string} [options.replace_pattern='##$1##'] pattern used when `unresolved_vars` is `'replace'`
     * @param {function|null} [options.success=null] browser-only async callback receiving the parsed string
     * @param {boolean} [options.write=false] Node-only flag to overwrite the file with parsed output
     * @throws {FileNotRetrievedError} in browser when the GET request fails
     * @returns {string|null} parsed string, or `null` when an async `success` callback is used in a browser
     */
    static parseFile(path, variables = {}, options = {
        unresolved_vars: 'throw',
        replace_pattern: '##$1##',
        success: null,
        write: false
    }) {
        const self = CurlyBracketParser;
        const opts = Object.assign(
            { unresolved_vars: 'throw', replace_pattern: '##$1##', success: null, write: false },
            typeof options === 'string' ? { unresolved_vars: options } : (options || {})
        );
        variables = variables || {};
        if (self._runByNode()) {
            const fs = require('fs');
            const file_content = fs.readFileSync(path, 'utf-8').toString();
            const parsed_content = self.parse(file_content, variables, opts);
            if (opts.write) {
                fs.writeFileSync(path, parsed_content);
            }
            return parsed_content;
        } else if (self._runByBrowser()) {
            const error_message = `Could not retrieve file '${path}' by GET.`;
            if (opts.success && typeof opts.success === 'function') {
                // async
                const request = new XMLHttpRequest();
                request.open('GET', path, true);
                request.onload = function () {
                    if (request.status === 200) {
                        const parsed_content = self.parse(request.responseText, variables, opts);
                        opts.success(parsed_content);
                    } else {
                        throw new FileNotRetrievedError(error_message + '\n' + request.statusText);
                    }
                };
                request.onerror = function () {
                    throw new FileNotRetrievedError(error_message);
                };
                request.send(null);
                return null;
            } else {
                // sync
                const request = new XMLHttpRequest();
                request.open('GET', path, false);
                request.send(null);
                if (request.status === 200) {
                    return self.parse(request.responseText, variables, opts);
                } else {
                    throw new FileNotRetrievedError(error_message + '\n' + request.statusText);
                }
            }
        }
        return null;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Parse given file content and write the parsed result back into the file.
     * Alias of `.parseFile` with `write: true` (does not mutate the caller's `options` object).
     *
     * Only available in Node.js (throws an `Error` in browsers).
     *
     * @example
     * // Node.js only
     * CurlyBracketParser.parseFileWrite('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
     *
     * @param {string} path path to file to parse and overwrite
     * @param {Object<string, *>} [variables={}] map of variable names to values
     * @param {Object|'throw'|'keep'|'replace'} [options={ unresolved_vars: 'throw', replace_pattern: '##$1##' }] parse options
     * @param {('throw'|'keep'|'replace')} [options.unresolved_vars='throw'] define how to act when unresolved variables remain
     * @param {string} [options.replace_pattern='##$1##'] pattern used when `unresolved_vars` is `'replace'`
     * @throws {Error} when called in a browser
     * @returns {string} parsed string written to the file
     */
    static parseFileWrite(path, variables = {}, options = { unresolved_vars: 'throw', replace_pattern: '##$1##' }) {
        const self = CurlyBracketParser;
        if (!self._runByNode()) {
            throw new Error('This method can only be run on node js, not in browser.');
        }
        const write_options = Object.assign(
            {},
            typeof options === 'string' ? { unresolved_vars: options } : (options || {}),
            { write: true }
        );
        return self.parseFile(path, variables, write_options);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Register a custom filter function.
     *
     * By default, registering a filter name that already exists (custom or built-in LuckyCase filter)
     * throws `FilterAlreadyRegisteredError`.
     * - Pass `{ raise_on_exist: false }` for idempotent registration (keeps the existing filter without throwing).
     * - Pass `{ overwrite: true }` to replace an existing filter without throwing.
     *
     * @example
     * CurlyBracketParser.registerFilter('shout', (val) => String(val).toUpperCase() + '!');
     * CurlyBracketParser.parse('{{word|shout}}', { word: 'hi' }); // => "HI!"
     *
     * @example
     * // Idempotent registration (keeps existing filter)
     * CurlyBracketParser.registerFilter('shout', (val) => val, { raise_on_exist: false });
     *
     * @example
     * // Explicit overwrite
     * CurlyBracketParser.registerFilter('shout', (val) => String(val) + '!!!', { overwrite: true });
     *
     * @param {string} name filter name
     * @param {function} filter_function transformation callback `(value) => result`
     * @param {Object} [options={ raise_on_exist: true, overwrite: false }] registration options
     * @param {boolean} [options.raise_on_exist=true] throw `FilterAlreadyRegisteredError` if filter already exists (ignored when `overwrite` is `true`)
     * @param {boolean} [options.overwrite=false] overwrite an existing filter without throwing
     * @throws {TypeError} if `filter_function` is not a function
     * @throws {FilterAlreadyRegisteredError} if filter exists and neither `overwrite: true` nor `raise_on_exist: false` is set
     */
    static registerFilter(name, filter_function, options = { raise_on_exist: true, overwrite: false }) {
        const self = CurlyBracketParser;
        if (typeof filter_function !== 'function') {
            throw new TypeError(`Given parameter 'filter_function' must be of type 'function'. It is of type '${typeof filter_function}'.`);
        }
        const opts = Object.assign({ raise_on_exist: true, overwrite: false }, options || {});
        if (self.isValidFilter(name)) {
            if (opts.overwrite) {
                self.registered_filters[name] = filter_function;
            } else if (opts.raise_on_exist !== false) {
                throw new FilterAlreadyRegisteredError(`The given filter name '${name}' is already registered`);
            }
        } else {
            self.registered_filters[name] = filter_function;
        }
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Unregister / remove a previously registered custom filter.
     *
     * @example
     * CurlyBracketParser.registerFilter('temp', (v) => v);
     * CurlyBracketParser.unregisterFilter('temp'); // => true
     * CurlyBracketParser.unregisterFilter('temp'); // => false
     *
     * @param {string} name name of the custom filter
     * @returns {boolean} `true` if the custom filter existed and was removed, `false` otherwise
     */
    static unregisterFilter(name) {
        const self = CurlyBracketParser;
        if (Object.prototype.hasOwnProperty.call(self.registered_filters, name)) {
            delete self.registered_filters[name];
            return true;
        }
        return false;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Process the given value with the given filter.
     *
     * @example
     * CurlyBracketParser.processFilter('snake_case', 'HelloWorld'); // => "hello_world"
     *
     * @param {string} name name of the filter to apply
     * @param {*} value value to apply the filter on
     * @throws {InvalidFilterError} if the given filter name is invalid
     * @returns {*} converted value with applied filter
     */
    static processFilter(name, value) {
        const self = CurlyBracketParser;
        if (Object.prototype.hasOwnProperty.call(self.registered_filters, name)) {
            return self.registered_filters[name](value);
        } else if (typeof LuckyCase !== 'undefined' && self.VALID_DEFAULT_FILTERS().includes(LuckyCase.toUpperCase(name)) && LuckyCase.isValidCaseType(LuckyCase.toUpperCase(name))) {
            return LuckyCase.convertCase(value, LuckyCase.toUpperCase(name));
        } else {
            const error_message = `Invalid filter '${name}'. Valid filters are: ${self.validFilters().join(' ')}`;
            throw new InvalidFilterError(error_message);
        }
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Retrieve deduplicated array with valid filter names (built-in LuckyCase filters and custom filters).
     *
     * @example
     * CurlyBracketParser.validFilters().includes('snake_case'); // => true
     *
     * @returns {Array<string>}
     */
    static validFilters() {
        const self = CurlyBracketParser;
        const default_filters = self.VALID_DEFAULT_FILTERS();
        const registered_filters = Object.keys(self.registered_filters);
        const default_filters_lower_case = default_filters.map((e) => e.toLocaleLowerCase());
        return Array.from(new Set(default_filters.concat(registered_filters).concat(default_filters_lower_case)));
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if a given filter name is valid (registered custom filter or case-insensitive LuckyCase default filter).
     *
     * @example
     * CurlyBracketParser.isValidFilter('snake_case'); // => true
     * CurlyBracketParser.isValidFilter('Snake_Case'); // => true
     * CurlyBracketParser.isValidFilter('nonexistent'); // => false
     *
     * @param {string} name filter name to check
     * @returns {boolean} `true` if filter exists, otherwise `false`
     */
    static isValidFilter(name) {
        const self = CurlyBracketParser;
        if (Object.prototype.hasOwnProperty.call(self.registered_filters, name)) {
            return true;
        }
        return typeof LuckyCase !== 'undefined' && self.VALID_DEFAULT_FILTERS().includes(LuckyCase.toUpperCase(name));
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Register a default variable whose function is evaluated automatically when not overridden by `variables`.
     * If the variable already exists and `overwrite` is not `true`, throws `VariableAlreadyRegisteredError`.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('app_version', () => '1.0.0');
     * CurlyBracketParser.parse('v{{app_version}}'); // => "v1.0.0"
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('app_version', () => '2.0.0', { overwrite: true });
     * CurlyBracketParser.parse('v{{app_version}}'); // => "v2.0.0"
     *
     * @param {string} name name of the default variable
     * @param {function} var_function function returning the variable value
     * @param {Object} [options={ overwrite: false }] registration options
     * @param {boolean} [options.overwrite=false] explicitly overwrite an existing default var without throwing
     * @throws {TypeError} if `var_function` is not a function
     * @throws {VariableAlreadyRegisteredError} if variable already exists and `overwrite` is not `true`
     * @returns {function} `var_function`
     */
    static registerDefaultVar(name, var_function, options = { overwrite: false }) {
        const self = CurlyBracketParser;
        if (typeof var_function !== 'function') {
            throw new TypeError(`Given parameter 'var_function' must be of type 'function'. It is of type '${typeof var_function}'.`);
        }
        const opts = Object.assign({ overwrite: false }, options || {});
        if (self.isRegisteredDefaultVar(name) && !opts.overwrite) {
            const error_message = `The given variable name '${name}' is already registered. If you want to override that variable explicitly, use option 'overwrite: true'!`;
            throw new VariableAlreadyRegisteredError(error_message);
        }
        self.registered_default_vars[name] = var_function;
        return var_function;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Return the current value of a registered default variable by invoking its callback.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('greeting', () => 'hello');
     * CurlyBracketParser.processDefaultVar('greeting'); // => "hello"
     *
     * @param {string} name name of the registered default variable
     * @throws {InvalidVariableError} if the default variable is not registered
     * @returns {*} the result of the registered default variable function
     */
    static processDefaultVar(name) {
        const self = CurlyBracketParser;
        if (Object.prototype.hasOwnProperty.call(self.registered_default_vars, name)) {
            return self.registered_default_vars[name]();
        }
        const error_message = `Invalid default variable '${name}'. Valid registered default variables are: ${Object.keys(self.registered_default_vars).join(' ')}`;
        throw new InvalidVariableError(error_message);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Unregister / remove an existing default variable.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('temp', () => 'val');
     * CurlyBracketParser.unregisterDefaultVar('temp'); // => true
     * CurlyBracketParser.unregisterDefaultVar('temp'); // => false
     *
     * @param {string} name name of the variable
     * @returns {boolean} `true` if variable existed and was unregistered, `false` otherwise
     */
    static unregisterDefaultVar(name) {
        const self = CurlyBracketParser;
        if (Object.prototype.hasOwnProperty.call(self.registered_default_vars, name)) {
            delete self.registered_default_vars[name];
            return true;
        }
        return false;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Return an array of registered default variable names.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('env', () => 'prod');
     * CurlyBracketParser.registeredDefaultVars(); // => ["env"]
     *
     * @returns {Array<string>}
     */
    static registeredDefaultVars() {
        const self = CurlyBracketParser;
        return Object.keys(self.registered_default_vars);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if the given variable is a registered default variable.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('env', () => 'prod');
     * CurlyBracketParser.isRegisteredDefaultVar('env'); // => true
     * CurlyBracketParser.isRegisteredDefaultVar('other'); // => false
     *
     * @param {string} name name of the variable
     * @returns {boolean} `true` if variable is registered, otherwise `false`
     */
    static isRegisteredDefaultVar(name) {
        const self = CurlyBracketParser;
        return Object.prototype.hasOwnProperty.call(self.registered_default_vars, name);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Return an object containing separated `name` and `filter` of a single variable token.
     *
     * @example
     * CurlyBracketParser.decodeVariable('{{var_name|filter_name}}'); // => { name: 'var_name', filter: 'filter_name' }
     *
     * @param {string} variable variable token string to decode
     * @returns {{ name: string, filter: (string|null) }|undefined} decoded variable object, or `undefined` if none matched
     */
    static decodeVariable(variable) {
        const self = CurlyBracketParser;
        return self.decodedVariables(variable)[0];
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Scan the given string for variables matching `{{var|optional_filter}}` and return their decoded names and filters.
     *
     * @example
     * CurlyBracketParser.decodedVariables('The {{my_var|my_filter}} is here'); // => [{ name: 'my_var', filter: 'my_filter' }]
     *
     * @param {string} string string to scan
     * @returns {Array<{ name: string, filter: (string|null) }>} array of decoded variable objects
     */
    static decodedVariables(string) {
        const self = CurlyBracketParser;
        const variables = [];
        const decoder = new RegExp(self.VARIABLE_DECODER_REGEX.source, 'gsm');
        while (true) {
            const res = decoder.exec(string);
            if (res) {
                const raw_filter = res[2] !== undefined ? res[2].trim() : '';
                variables.push({ name: res[1].trim(), filter: raw_filter !== '' ? raw_filter : null });
            } else {
                break;
            }
        }
        return variables;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Scan the given string for raw variable tokens matching `{{...}}`.
     *
     * @example
     * CurlyBracketParser.variables('Hello {{name|pascal_case}} and {{age}}'); // => ["{{name|pascal_case}}", "{{age}}"]
     * CurlyBracketParser.variables('No vars here'); // => []
     *
     * @param {string} string string to scan
     * @returns {Array<string>} array of raw variable tokens (empty array when none match)
     */
    static variables(string) {
        const self = CurlyBracketParser;
        return string.match(self.VARIABLE_REGEX) || [];
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if any variable token is included in the given string.
     *
     * @example
     * CurlyBracketParser.isAnyVariableIncluded('Hello {{name}}'); // => true
     * CurlyBracketParser.isAnyVariableIncluded('Hello world'); // => false
     *
     * @param {string} string string to inspect
     * @returns {boolean} `true` if any variable is included, otherwise `false`
     */
    static isAnyVariableIncluded(string) {
        const self = CurlyBracketParser;
        return string.match(self.VARIABLE_REGEX) !== null;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if at least one of the given variable names is included in the given string.
     *
     * @example
     * CurlyBracketParser.includesOneVariableOf(['name', 'id'], 'Hello {{name}}'); // => true
     * CurlyBracketParser.includesOneVariableOf(['age'], 'Hello {{name}}'); // => false
     *
     * @param {Array<string>} variable_names candidate variable names to check
     * @param {string} string string to inspect
     * @returns {boolean} `true` if one of `variable_names` is included, otherwise `false`
     */
    static includesOneVariableOf(variable_names, string) {
        const self = CurlyBracketParser;
        for (const val of self.decodedVariables(string)) {
            if (variable_names.includes(val.name)) {
                return true;
            }
        }
        return false;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Single-pass recursive parser tracking active variables per call branch for cycle detection.
     *
     * @param {string} string
     * @param {Object<string, *>} variables
     * @param {{ unresolved_vars: string, replace_pattern: string }} opts
     * @param {Set<string>} active_vars
     * @returns {string}
     * @private
     */
    static _parseRecursive(string, variables, opts, active_vars) {
        const self = CurlyBracketParser;
        if (!self.isAnyVariableIncluded(string)) {
            return string;
        }
        const single_decoder = /^{{([^{}\|]*)(?:\|([^{}\|]*))?}}$/s;
        return string.replace(new RegExp(self.VARIABLE_REGEX.source, 'gs'), (match) => {
            const decoded_match = single_decoder.exec(match);
            if (!decoded_match) {
                return match;
            }
            const raw_name = decoded_match[1].trim();
            const raw_filter = decoded_match[2] !== undefined ? decoded_match[2].trim() : '';
            const filter = raw_filter !== '' ? raw_filter : null;
            const name = raw_name === '' ? "''" : raw_name;

            let value = null;
            let resolved = false;
            let cycle_key = null;

            if (name.length >= 2 && ((name.startsWith("'") && name.endsWith("'")) || (name.startsWith('"') && name.endsWith('"')))) {
                value = name.substring(1, name.length - 1);
                resolved = true;
            } else if (self._isNumberLiteral(name)) {
                value = Number(name.replace(/_/g, ''));
                resolved = true;
            } else if (Object.prototype.hasOwnProperty.call(variables, name)) {
                cycle_key = name;
                value = self._normalizeEmptyValue(variables[name]);
                resolved = true;
            } else if (self._isTreeVariableString(name) && self._hasTreeProperty(variables, name)) {
                cycle_key = name;
                value = self._normalizeEmptyValue(self._extractTreeVariable(variables, name));
                resolved = true;
            } else if (self.isRegisteredDefaultVar(name)) {
                cycle_key = name;
                value = self._normalizeEmptyValue(self.processDefaultVar(name));
                resolved = true;
            }

            if (!resolved) {
                return match;
            }

            if (cycle_key !== null) {
                if (active_vars.has(cycle_key)) {
                    throw new CircularReferenceError('Circular reference: ' + match);
                }
                if (typeof value === 'string' && self.isAnyVariableIncluded(value)) {
                    active_vars.add(cycle_key);
                    try {
                        value = self._parseRecursive(value, variables, opts, active_vars);
                    } finally {
                        active_vars.delete(cycle_key);
                    }
                    if (opts.unresolved_vars === 'throw' && self.isAnyVariableIncluded(value)) {
                        throw new UnresolvedVariablesError(`There are unresolved variables in the given string: ${self.variables(value)}`);
                    }
                }
            }

            if (filter) {
                value = self.processFilter(filter, value);
            }
            return (value === undefined || value === null) ? '' : String(value);
        });
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if `name` is a valid embedded numeric literal (decimal, underscore-separated, or hex) without using `eval()`.
     *
     * @param {string} name
     * @returns {boolean}
     * @private
     */
    static _isNumberLiteral(name) {
        return /^(?:(?:0|[1-9](?:_?[0-9])*)(?:\.(?:[0-9](?:_?[0-9])*)?)?|\.[0-9](?:_?[0-9])*|0[xX][0-9A-Fa-f]+)$/.test(name);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Convert empty sentinel values (`undefined`, `NaN`, `null`, `Infinity`) into `''`.
     *
     * @param {*} value
     * @returns {*}
     * @private
     */
    static _normalizeEmptyValue(value) {
        if (Typifier.isUndefined(value) || Typifier.isNaN(value) || Typifier.isNull(value) || Typifier.isInfinity(value)) {
            return '';
        }
        return value;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Replace all search matches with replace variable.
     *
     * @param {string} string
     * @param {string} search
     * @param {*} replace
     * @returns {string} resulting string
     * @private
     */
    static _replaceAll(string, search, replace) {
        const replacement = (replace === undefined || replace === null) ? '' : String(replace);
        return string.split(search).join(replacement);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if this JavaScript is running in Node.js.
     *
     * @returns {boolean} `true` if running in Node.js (not browser)
     * @private
     */
    static _runByNode() {
        return Boolean(typeof module !== 'undefined' && module.exports);
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if this JavaScript is running in a browser.
     *
     * @returns {boolean} `true` if running in a browser
     * @private
     */
    static _runByBrowser() {
        const self = CurlyBracketParser;
        return !self._runByNode();
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if the given string is a valid tree variable string.
     * Must include at least one dot preceded and followed by non-dot characters.
     *
     * @param {string} name
     * @param {{ throw_error_on_false: boolean }} [options={ throw_error_on_false: false }]
     * @returns {boolean}
     * @private
     */
    static _isTreeVariableString(name, options = { throw_error_on_false: false }) {
        const is_valid = /^[^.]+(\.[^.]+)+$/.test(name.trim());
        if (!is_valid && options && options.throw_error_on_false) {
            throw new InvalidTreeVariableStringError(name);
        }
        return is_valid;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Safely look up a nested tree property without throwing on missing paths or `null`/`undefined`/`Object.create(null)` values.
     *
     * @param {Object} variables
     * @param {string} name
     * @returns {{ found: boolean, value: * }}
     * @private
     */
    static _lookupTreeProperty(variables, name) {
        const self = CurlyBracketParser;
        const trimmed = name.trim();
        self._isTreeVariableString(trimmed, { throw_error_on_false: true });
        const levels = trimmed.split('.');
        let dig_value = variables;
        for (let i = 0; i < levels.length; ++i) {
            if (dig_value === null || dig_value === undefined || (typeof dig_value !== 'object' && typeof dig_value !== 'function')) {
                return { found: false, value: undefined };
            }
            if (!Object.prototype.hasOwnProperty.call(dig_value, levels[i])) {
                return { found: false, value: undefined };
            }
            dig_value = dig_value[levels[i]];
        }
        return { found: true, value: dig_value };
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Extract variable value by tree variable string.
     *
     * @param {Object} variables
     * @param {string} name
     * @throws {InvalidTreeVariableStringError} if `name` is not a valid tree variable path
     * @throws {TreeVariableNotFoundError} if the tree variable does not exist
     * @returns {*}
     * @private
     */
    static _extractTreeVariable(variables, name) {
        const self = CurlyBracketParser;
        const result = self._lookupTreeProperty(variables, name);
        if (!result.found) {
            throw new TreeVariableNotFoundError(`Tree variable not found: '${name}'`);
        }
        return result.value;
    }

    //----------------------------------------------------------------------------------------------------

    /**
     * Check if the given tree property is defined.
     *
     * @param {Object} variables
     * @param {string} name
     * @returns {boolean}
     * @private
     */
    static _hasTreeProperty(variables, name) {
        const self = CurlyBracketParser;
        return self._lookupTreeProperty(variables, name).found;
    }
}

/**
 * @type {string}
 * @private
 */
CurlyBracketParser._version = '1.4.0';

CurlyBracketParser.registered_filters = {};
CurlyBracketParser.registered_default_vars = {};

// constants for formats
CurlyBracketParser.VARIABLE_DECODER_REGEX = /{{([^{}\|]*)(?:\|([^{}\|]*))?}}/gsm;
CurlyBracketParser.VARIABLE_REGEX = /{{[^{}]*}}/gsm;
CurlyBracketParser.VALID_DEFAULT_FILTERS = () => {
    if (typeof LuckyCase !== 'undefined') {
        return Object.keys(LuckyCase.CASES);
    } else {
        return [];
    }
};




class CircularReferenceError extends Error {
    constructor(message) {
        super(message);
        this.name = "CircularReferenceError";
    }
}


class FileNotRetrievedError extends Error {
    constructor(message) {
        super(message);
        this.name = "FileNotRetrievedError";
    }
}


class FilterAlreadyRegisteredError extends Error {
    constructor(message) {
        super(message);
        this.name = "FilterAlreadyRegisteredError";
    }
}


class InvalidFilterError extends Error {
    constructor(message) {
        super(message);
        this.name = "InvalidFilterError";
    }
}


class InvalidTreeVariableStringError extends Error {
    constructor(message) {
        super(message);
        this.name = "InvalidTreeVariableStringError";
    }
}


class InvalidVariableError extends Error {
    constructor(message) {
        super(message);
        this.name = "InvalidVariableError";
    }
}


class TreeVariableNotFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = "TreeVariableNotFoundError";
    }
}


class UnresolvedVariablesError extends Error {
    constructor(message) {
        super(message);
        this.name = "UnresolvedVariablesError";
    }
}


class VariableAlreadyRegisteredError extends Error {
    constructor(message) {
        super(message);
        this.name = "VariableAlreadyRegisteredError";
    }
}

