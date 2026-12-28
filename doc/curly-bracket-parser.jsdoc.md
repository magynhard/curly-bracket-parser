<a name="CurlyBracketParser"></a>

## CurlyBracketParser
CurlyBracketParser

Parse variables with curly brackets within templates/strings or files.
Use filters for special cases.

* [CurlyBracketParser](#CurlyBracketParser)
    * [.getVersion()](#CurlyBracketParser.getVersion) &rarr; <code>string</code>
    * [.parse(string, [variables], [options])](#CurlyBracketParser.parse) &rarr; <code>string</code>
    * [.parseFile(path, [variables], [options])](#CurlyBracketParser.parseFile) &rarr; <code>string</code> \| <code>null</code>
    * [.parseFileWrite(path, [variables], [options])](#CurlyBracketParser.parseFileWrite) &rarr; <code>string</code>
    * [.registerFilter(name, filter_function, [options])](#CurlyBracketParser.registerFilter)
    * [.unregisterFilter(name)](#CurlyBracketParser.unregisterFilter) &rarr; <code>boolean</code>
    * [.processFilter(name, value)](#CurlyBracketParser.processFilter) &rarr; <code>\*</code>
    * [.validFilters()](#CurlyBracketParser.validFilters) &rarr; <code>Array.&lt;string&gt;</code>
    * [.isValidFilter(name)](#CurlyBracketParser.isValidFilter) &rarr; <code>boolean</code>
    * [.registerDefaultVar(name, var_function, [options])](#CurlyBracketParser.registerDefaultVar) &rarr; <code>function</code>
    * [.processDefaultVar(name)](#CurlyBracketParser.processDefaultVar) &rarr; <code>\*</code>
    * [.unregisterDefaultVar(name)](#CurlyBracketParser.unregisterDefaultVar) &rarr; <code>boolean</code>
    * [.registeredDefaultVars()](#CurlyBracketParser.registeredDefaultVars) &rarr; <code>Array.&lt;string&gt;</code>
    * [.isRegisteredDefaultVar(name)](#CurlyBracketParser.isRegisteredDefaultVar) &rarr; <code>boolean</code>
    * [.decodeVariable(variable)](#CurlyBracketParser.decodeVariable) &rarr; <code>Object</code> \| <code>undefined</code>
    * [.decodedVariables(string)](#CurlyBracketParser.decodedVariables) &rarr; <code>Array.&lt;{name: string, filter: (string\|null)}&gt;</code>
    * [.variables(string)](#CurlyBracketParser.variables) &rarr; <code>Array.&lt;string&gt;</code>
    * [.isAnyVariableIncluded(string)](#CurlyBracketParser.isAnyVariableIncluded) &rarr; <code>boolean</code>
    * [.includesOneVariableOf(variable_names, string)](#CurlyBracketParser.includesOneVariableOf) &rarr; <code>boolean</code>

<a name="CurlyBracketParser.getVersion"></a>

### CurlyBracketParser.getVersion() &rarr; <code>string</code>
Get the version of the used library.
**Example**  
```js
CurlyBracketParser.getVersion(); // => "1.4.0"
```
<a name="CurlyBracketParser.parse"></a>

### CurlyBracketParser.parse(string, [variables], [options]) &rarr; <code>string</code>
Parse given string and replace the included variables by the given variables.

Variable values of type `null`, `undefined`, `NaN`, or `Infinity` are processed as empty strings.
Nested variables are expanded recursively before applying any outer filter.
**Returns**: <code>string</code> - parsed string  
**Throws**:

- <code>TypeError</code> if `string` is not a string
- <code>CircularReferenceError</code> if variable references form a cycle
- <code>UnresolvedVariablesError</code> if `unresolved_vars` is `'throw'` and variables remain unresolved


| Param | Type | Default | Description |
| --- | --- | --- | --- |
| string | <code>string</code> |  | template string to parse |
| [variables] | <code>Object.&lt;string, \*&gt;</code> | <code>{}</code> | map of variable names (or nested objects) to values |
| [options] | <code>Object</code> \| <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> | <code>{ unresolved_vars: &#x27;throw&#x27;, replace_pattern: &#x27;##$1##&#x27; }</code> | parse options (or mode string for backward compatibility) |
| [options.unresolved_vars] | <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> | <code>&#x27;throw&#x27;</code> | define how to act when unresolved variables remain |
| [options.replace_pattern] | <code>string</code> | <code>&quot;&#x27;##$1##&#x27;&quot;</code> | pattern used when `unresolved_vars` is `'replace'` (`$1` = var name, `$2` = filter) |

**Example**  
```js
CurlyBracketParser.parse('Hello {{name}}!', { name: 'World' }); // => "Hello World!"
```
**Example**  
```js
CurlyBracketParser.parse('{{item|snake_case}}', { item: 'MegaSuperItem' }); // => "mega_super_item"
```
**Example**  
```js
CurlyBracketParser.parse('Hello {{missing}}', {}, { unresolved_vars: 'keep' }); // => "Hello {{missing}}"
```
**Example**  
```js
CurlyBracketParser.parse('Hello {{missing|upper}}', {}, { unresolved_vars: 'replace', replace_pattern: '##$1:$2##' }); // => "Hello ##missing:upper##"
```
<a name="CurlyBracketParser.parseFile"></a>

### CurlyBracketParser.parseFile(path, [variables], [options]) &rarr; <code>string</code> \| <code>null</code>
Parse given file content and replace the included variables by the given variables.

In Node.js, reads the file synchronously from the filesystem (and writes back when `options.write` is `true`).
In a browser, issues an `XMLHttpRequest` `GET` request (synchronous unless `options.success` callback is provided).
**Returns**: <code>string</code> \| <code>null</code> - parsed string, or `null` when an async `success` callback is used in a browser  
**Throws**:

- <code>FileNotRetrievedError</code> in browser when the GET request fails


| Param | Type | Default | Description |
| --- | --- | --- | --- |
| path | <code>string</code> |  | path or URL to file to parse |
| [variables] | <code>Object.&lt;string, \*&gt;</code> | <code>{}</code> | map of variable names to values |
| [options] | <code>Object</code> \| <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> |  | parse and file options |
| [options.unresolved_vars] | <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> | <code>&#x27;throw&#x27;</code> | define how to act when unresolved variables remain |
| [options.replace_pattern] | <code>string</code> | <code>&quot;&#x27;##$1##&#x27;&quot;</code> | pattern used when `unresolved_vars` is `'replace'` |
| [options.success] | <code>function</code> \| <code>null</code> | <code></code> | browser-only async callback receiving the parsed string |
| [options.write] | <code>boolean</code> | <code>false</code> | Node-only flag to overwrite the file with parsed output |

**Example**  
```js
// Node.js
CurlyBracketParser.parseFile('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
```
**Example**  
```js
// Browser (async)
CurlyBracketParser.parseFile('/template.txt', { title: 'Welcome' }, {
    success: (parsed) => console.log(parsed)
}); // => null
```
<a name="CurlyBracketParser.parseFileWrite"></a>

### CurlyBracketParser.parseFileWrite(path, [variables], [options]) &rarr; <code>string</code>
Parse given file content and write the parsed result back into the file.
Alias of `.parseFile` with `write: true` (does not mutate the caller's `options` object).

Only available in Node.js (throws an `Error` in browsers).
**Returns**: <code>string</code> - parsed string written to the file  
**Throws**:

- <code>Error</code> when called in a browser


| Param | Type | Default | Description |
| --- | --- | --- | --- |
| path | <code>string</code> |  | path to file to parse and overwrite |
| [variables] | <code>Object.&lt;string, \*&gt;</code> | <code>{}</code> | map of variable names to values |
| [options] | <code>Object</code> \| <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> | <code>{ unresolved_vars: &#x27;throw&#x27;, replace_pattern: &#x27;##$1##&#x27; }</code> | parse options |
| [options.unresolved_vars] | <code>&#x27;throw&#x27;</code> \| <code>&#x27;keep&#x27;</code> \| <code>&#x27;replace&#x27;</code> | <code>&#x27;throw&#x27;</code> | define how to act when unresolved variables remain |
| [options.replace_pattern] | <code>string</code> | <code>&quot;&#x27;##$1##&#x27;&quot;</code> | pattern used when `unresolved_vars` is `'replace'` |

**Example**  
```js
// Node.js only
CurlyBracketParser.parseFileWrite('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
```
<a name="CurlyBracketParser.registerFilter"></a>

### CurlyBracketParser.registerFilter(name, filter_function, [options])
Register a custom filter function.

By default, registering a filter name that already exists (custom or built-in LuckyCase filter)
throws `FilterAlreadyRegisteredError`.
- Pass `{ raise_on_exist: false }` for idempotent registration (keeps the existing filter without throwing).
- Pass `{ overwrite: true }` to replace an existing filter without throwing.
**Throws**:

- <code>TypeError</code> if `filter_function` is not a function
- <code>FilterAlreadyRegisteredError</code> if filter exists and neither `overwrite: true` nor `raise_on_exist: false` is set


| Param | Type | Default | Description |
| --- | --- | --- | --- |
| name | <code>string</code> |  | filter name |
| filter_function | <code>function</code> |  | transformation callback `(value) => result` |
| [options] | <code>Object</code> | <code>{ raise_on_exist: true, overwrite: false }</code> | registration options |
| [options.raise_on_exist] | <code>boolean</code> | <code>true</code> | throw `FilterAlreadyRegisteredError` if filter already exists (ignored when `overwrite` is `true`) |
| [options.overwrite] | <code>boolean</code> | <code>false</code> | overwrite an existing filter without throwing |

**Example**  
```js
CurlyBracketParser.registerFilter('shout', (val) => String(val).toUpperCase() + '!');
CurlyBracketParser.parse('{{word|shout}}', { word: 'hi' }); // => "HI!"
```
**Example**  
```js
// Idempotent registration (keeps existing filter)
CurlyBracketParser.registerFilter('shout', (val) => val, { raise_on_exist: false });
```
**Example**  
```js
// Explicit overwrite
CurlyBracketParser.registerFilter('shout', (val) => String(val) + '!!!', { overwrite: true });
```
<a name="CurlyBracketParser.unregisterFilter"></a>

### CurlyBracketParser.unregisterFilter(name) &rarr; <code>boolean</code>
Unregister / remove a previously registered custom filter.
**Returns**: <code>boolean</code> - `true` if the custom filter existed and was removed, `false` otherwise  

| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | name of the custom filter |

**Example**  
```js
CurlyBracketParser.registerFilter('temp', (v) => v);
CurlyBracketParser.unregisterFilter('temp'); // => true
CurlyBracketParser.unregisterFilter('temp'); // => false
```
<a name="CurlyBracketParser.processFilter"></a>

### CurlyBracketParser.processFilter(name, value) &rarr; <code>\*</code>
Process the given value with the given filter.
**Returns**: <code>\*</code> - converted value with applied filter  
**Throws**:

- <code>InvalidFilterError</code> if the given filter name is invalid


| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | name of the filter to apply |
| value | <code>\*</code> | value to apply the filter on |

**Example**  
```js
CurlyBracketParser.processFilter('snake_case', 'HelloWorld'); // => "hello_world"
```
<a name="CurlyBracketParser.validFilters"></a>

### CurlyBracketParser.validFilters() &rarr; <code>Array.&lt;string&gt;</code>
Retrieve deduplicated array with valid filter names (built-in LuckyCase filters and custom filters).
**Example**  
```js
CurlyBracketParser.validFilters().includes('snake_case'); // => true
```
<a name="CurlyBracketParser.isValidFilter"></a>

### CurlyBracketParser.isValidFilter(name) &rarr; <code>boolean</code>
Check if a given filter name is valid (registered custom filter or case-insensitive LuckyCase default filter).
**Returns**: <code>boolean</code> - `true` if filter exists, otherwise `false`  

| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | filter name to check |

**Example**  
```js
CurlyBracketParser.isValidFilter('snake_case'); // => true
CurlyBracketParser.isValidFilter('Snake_Case'); // => true
CurlyBracketParser.isValidFilter('nonexistent'); // => false
```
<a name="CurlyBracketParser.registerDefaultVar"></a>

### CurlyBracketParser.registerDefaultVar(name, var_function, [options]) &rarr; <code>function</code>
Register a default variable whose function is evaluated automatically when not overridden by `variables`.
If the variable already exists and `overwrite` is not `true`, throws `VariableAlreadyRegisteredError`.
**Returns**: <code>function</code> - `var_function`  
**Throws**:

- <code>TypeError</code> if `var_function` is not a function
- <code>VariableAlreadyRegisteredError</code> if variable already exists and `overwrite` is not `true`


| Param | Type | Default | Description |
| --- | --- | --- | --- |
| name | <code>string</code> |  | name of the default variable |
| var_function | <code>function</code> |  | function returning the variable value |
| [options] | <code>Object</code> | <code>{ overwrite: false }</code> | registration options |
| [options.overwrite] | <code>boolean</code> | <code>false</code> | explicitly overwrite an existing default var without throwing |

**Example**  
```js
CurlyBracketParser.registerDefaultVar('app_version', () => '1.0.0');
CurlyBracketParser.parse('v{{app_version}}'); // => "v1.0.0"
```
**Example**  
```js
CurlyBracketParser.registerDefaultVar('app_version', () => '2.0.0', { overwrite: true });
CurlyBracketParser.parse('v{{app_version}}'); // => "v2.0.0"
```
<a name="CurlyBracketParser.processDefaultVar"></a>

### CurlyBracketParser.processDefaultVar(name) &rarr; <code>\*</code>
Return the current value of a registered default variable by invoking its callback.
**Returns**: <code>\*</code> - the result of the registered default variable function  
**Throws**:

- <code>InvalidVariableError</code> if the default variable is not registered


| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | name of the registered default variable |

**Example**  
```js
CurlyBracketParser.registerDefaultVar('greeting', () => 'hello');
CurlyBracketParser.processDefaultVar('greeting'); // => "hello"
```
<a name="CurlyBracketParser.unregisterDefaultVar"></a>

### CurlyBracketParser.unregisterDefaultVar(name) &rarr; <code>boolean</code>
Unregister / remove an existing default variable.
**Returns**: <code>boolean</code> - `true` if variable existed and was unregistered, `false` otherwise  

| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | name of the variable |

**Example**  
```js
CurlyBracketParser.registerDefaultVar('temp', () => 'val');
CurlyBracketParser.unregisterDefaultVar('temp'); // => true
CurlyBracketParser.unregisterDefaultVar('temp'); // => false
```
<a name="CurlyBracketParser.registeredDefaultVars"></a>

### CurlyBracketParser.registeredDefaultVars() &rarr; <code>Array.&lt;string&gt;</code>
Return an array of registered default variable names.
**Example**  
```js
CurlyBracketParser.registerDefaultVar('env', () => 'prod');
CurlyBracketParser.registeredDefaultVars(); // => ["env"]
```
<a name="CurlyBracketParser.isRegisteredDefaultVar"></a>

### CurlyBracketParser.isRegisteredDefaultVar(name) &rarr; <code>boolean</code>
Check if the given variable is a registered default variable.
**Returns**: <code>boolean</code> - `true` if variable is registered, otherwise `false`  

| Param | Type | Description |
| --- | --- | --- |
| name | <code>string</code> | name of the variable |

**Example**  
```js
CurlyBracketParser.registerDefaultVar('env', () => 'prod');
CurlyBracketParser.isRegisteredDefaultVar('env'); // => true
CurlyBracketParser.isRegisteredDefaultVar('other'); // => false
```
<a name="CurlyBracketParser.decodeVariable"></a>

### CurlyBracketParser.decodeVariable(variable) &rarr; <code>Object</code> \| <code>undefined</code>
Return an object containing separated `name` and `filter` of a single variable token.
**Returns**: <code>Object</code> \| <code>undefined</code> - decoded variable object, or `undefined` if none matched  

| Param | Type | Description |
| --- | --- | --- |
| variable | <code>string</code> | variable token string to decode |

**Example**  
```js
CurlyBracketParser.decodeVariable('{{var_name|filter_name}}'); // => { name: 'var_name', filter: 'filter_name' }
```
<a name="CurlyBracketParser.decodedVariables"></a>

### CurlyBracketParser.decodedVariables(string) &rarr; <code>Array.&lt;{name: string, filter: (string\|null)}&gt;</code>
Scan the given string for variables matching `{{var|optional_filter}}` and return their decoded names and filters.
**Returns**: <code>Array.&lt;{name: string, filter: (string\|null)}&gt;</code> - array of decoded variable objects  

| Param | Type | Description |
| --- | --- | --- |
| string | <code>string</code> | string to scan |

**Example**  
```js
CurlyBracketParser.decodedVariables('The {{my_var|my_filter}} is here'); // => [{ name: 'my_var', filter: 'my_filter' }]
```
<a name="CurlyBracketParser.variables"></a>

### CurlyBracketParser.variables(string) &rarr; <code>Array.&lt;string&gt;</code>
Scan the given string for raw variable tokens matching `{{...}}`.
**Returns**: <code>Array.&lt;string&gt;</code> - array of raw variable tokens (empty array when none match)  

| Param | Type | Description |
| --- | --- | --- |
| string | <code>string</code> | string to scan |

**Example**  
```js
CurlyBracketParser.variables('Hello {{name|pascal_case}} and {{age}}'); // => ["{{name|pascal_case}}", "{{age}}"]
CurlyBracketParser.variables('No vars here'); // => []
```
<a name="CurlyBracketParser.isAnyVariableIncluded"></a>

### CurlyBracketParser.isAnyVariableIncluded(string) &rarr; <code>boolean</code>
Check if any variable token is included in the given string.
**Returns**: <code>boolean</code> - `true` if any variable is included, otherwise `false`  

| Param | Type | Description |
| --- | --- | --- |
| string | <code>string</code> | string to inspect |

**Example**  
```js
CurlyBracketParser.isAnyVariableIncluded('Hello {{name}}'); // => true
CurlyBracketParser.isAnyVariableIncluded('Hello world'); // => false
```
<a name="CurlyBracketParser.includesOneVariableOf"></a>

### CurlyBracketParser.includesOneVariableOf(variable_names, string) &rarr; <code>boolean</code>
Check if at least one of the given variable names is included in the given string.
**Returns**: <code>boolean</code> - `true` if one of `variable_names` is included, otherwise `false`  

| Param | Type | Description |
| --- | --- | --- |
| variable_names | <code>Array.&lt;string&gt;</code> | candidate variable names to check |
| string | <code>string</code> | string to inspect |

**Example**  
```js
CurlyBracketParser.includesOneVariableOf(['name', 'id'], 'Hello {{name}}'); // => true
CurlyBracketParser.includesOneVariableOf(['age'], 'Hello {{name}}'); // => false
```
