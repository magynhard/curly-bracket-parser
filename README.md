<div align="center">
  <img src="doc/_assets/logo.png" alt="curly-bracket-parser logo" width="160">
</div>

# curly-bracket-parser
[![npm package](https://img.shields.io/npm/v/curly-bracket-parser?color=default&style=plastic&logo=npm&logoColor=red)](https://www.npmjs.com/package/curly-bracket-parser)
[![GitHub release (latest by date)](https://img.shields.io/github/v/release/magynhard/curly-bracket-parser?color=default&label=browser&logo=javascript&style=plastic)](https://github.com/magynhard/curly-bracket-parser/releases)
![downloads](https://img.shields.io/npm/dt/curly-bracket-parser?color=blue&style=plastic)
[![License: MIT](https://img.shields.io/badge/License-MIT-gold.svg?style=plastic&logo=mit)](LICENSE)

> JavaScript library providing a simple parser to replace curly brackets `{{like_this}}` inside strings like URLs, texts, or even files (Node.js only) easily. Available for Node.js and browser!

#### Custom filters

Additional support for built-in filters and custom filters makes them more powerful: `{{example|my_filter}}`

[LuckyCase](https://github.com/magynhard/lucky-case) case formats are supported as default filters via Node.js dependency, and in the browser optionally if `LuckyCase` is loaded as well (bundled version).

#### Variable trees

Support for variable trees, e.g.: `{{my.tree.variable}}`

#### Ruby version
It is a port of my Ruby gem [curly_bracket_parser](https://github.com/magynhard/curly_bracket_parser), with several additional features.




# Contents

* [Installation](#installation)
* [Usage examples](#usage)
* [TypeScript](#typescript)
* [Documentation](#documentation)
* [Contributing](#contributing)



<a name="installation"></a>
## Installation

### Option 1: Node.js - yarn

In your project root directory execute the following command:
```bash
yarn add curly-bracket-parser
```

### Option 2: Node.js - npm

In your project root directory execute the following command:
```bash
npm install curly-bracket-parser
```

### Option 3: Browser

There are two versions, default and bundled.

* The ***bundled version*** has [LuckyCase](https://github.com/magynhard/lucky-case) (case filters) and [Typifier](https://github.com/magynhard/typifier) included (`curly-bracket-parser.bundle.js` and `curly-bracket-parser.bundle.min.js`).
* The ***default version*** comes without predefined default filters, so you can use your custom filters with a much smaller bundle size. You need to load [Typifier](https://github.com/magynhard/typifier) separately, and you can optionally load LuckyCase as well — `CurlyBracketParser` detects `LuckyCase` automatically (`curly-bracket-parser.js` and `curly-bracket-parser.min.js`).

Download the `curly-bracket-parser.min.js` or `curly-bracket-parser.bundle.min.js` at the [release page](https://github.com/magynhard/curly-bracket-parser/releases), put it in an appropriate folder (e.g. `js/lib`), and reference it with a script tag in your project:
```html
<script type="text/javascript" src="js/lib/curly-bracket-parser.min.js"></script>
```

If you are using a packager, you should add the source file to your build pipeline.





<a name="usage"></a>
## Usage examples

You can either parse variables inside strings or directly in files.

### Basic

```javascript
const url = "https://my-domain.com/items/{{item_id}}";
const final_url = CurlyBracketParser.parse(url, { item_id: 123 });
// => "https://my-domain.com/items/123"
```

Nested variables inside variables are supported as well:
```javascript
const tmpl = "This is my template with {{my_nested_variable}}";
const my_nested_variable = "my {{nested}} variable";
const parsed_tmpl = CurlyBracketParser.parse(tmpl, { my_nested_variable, nested: 'pizza' });
// => "This is my template with my pizza variable"
```


### Filters

You can register your own filters, or if you use the bundled version, all cases of LuckyCase.

```javascript
const url = "https://my-domain.com/catalog/{{item_name|snake_case}}";
const final_url = CurlyBracketParser.parse(url, { item_name: 'MegaSuperItem' });
// => "https://my-domain.com/catalog/mega_super_item"
```

For a list of built-in filters in the bundled version visit [LuckyCase](https://github.com/magynhard/lucky-case).

#### Define your custom filter

```javascript
CurlyBracketParser.registerFilter('7times', (string) => {
    return string.repeat(7);
});

const text = "Paul went out and screamed: A{{scream|7times}}h";
const final_text = CurlyBracketParser.parse(text, { scream: 'a' });
// => "Paul went out and screamed: Aaaaaaaah"
```

By default, registering an already existing filter name (custom or built-in LuckyCase filter) throws `FilterAlreadyRegisteredError`:
- Pass `{ raise_on_exist: false }` for idempotent registration (keeps the existing filter without throwing).
- Pass `{ overwrite: true }` to replace an existing filter without throwing.
- Call `CurlyBracketParser.unregisterFilter(name)` to remove a custom filter.

### Value variables

For special cases you can directly define or set variables inside the template — usually most useful combined with custom filters.

You can use single/double quotes for strings or numbers (integers, underscore-separated numbers, floats, hex literals). Empty values (`{{}}`, `{{|filter}}`) evaluate to an empty string.

```javascript
const tmpl = `This is a {{'string'|pascal_case}} and today is {{"today"|date_filter}}. Peter is {{'1990-10-05'|iso_date_age}} years old. His girlfriend's name is {{girl|pascal_case}} and she is {{16|double_number}} years old. This article has been written at {{|date_now_formatted}}`;
const parsed = CurlyBracketParser.parse(tmpl, { girl: "anna" });
```

### Files

<ins>test.html</ins>
```html
<h1>{{title|sentence_case}}</h1>
```

```javascript
const parsed_file = CurlyBracketParser.parseFile('./test.html', { title: 'WelcomeAtHome' });
// => "<h1>Welcome at home</h1>"
```

Use `.parseFileWrite` instead to write the parsed string directly into the file!

As browsers are not allowed to write to the file system, `.parseFileWrite` is only available on Node.js. Running `.parseFile` in a browser fires an `HTTP GET` request (`XMLHttpRequest`) with the given path to read the file.

### Default variables

You can define default variables, which will be replaced automatically without passing them as parameters, and can be overridden via `variables`.

Because you provide callback functions, values can dynamically depend on runtime state (e.g. current date).

```javascript
CurlyBracketParser.registerDefaultVar('version', () => '1.0.2');

const text = "You are running version {{version}}";
CurlyBracketParser.parse(text);
// => "You are running version 1.0.2"
CurlyBracketParser.parse(text, { version: '0.7.0' });
// => "You are running version 0.7.0"
```

Pass `{ overwrite: true }` to `registerDefaultVar` to explicitly replace an existing default variable.





<a name="typescript"></a>
## TypeScript

Optional TypeScript declarations are bundled alongside the source (`src/curly-bracket-parser/curly-bracket-parser.d.ts` and `src/curly-bracket-parser/custom-errors/*.d.ts`) and wired via `types` and `exports["."].types` in `package.json`.

```typescript
import CurlyBracketParser = require('curly-bracket-parser');
import CircularReferenceError = require('curly-bracket-parser/custom-errors/circular-reference-error');

const result: string = CurlyBracketParser.parse('Hello {{name}}!', { name: 'TS' }, {
    unresolved_vars: 'keep',
});
```

Validate declarations locally with:

```bash
yarn typecheck
```





<a name="documentation"></a>
## Documentation
Check out the *jsdoc* documentation [here](doc/curly-bracket-parser.jsdoc.md).





<a name="contributing"></a>
## Contributing

Bug reports and pull requests are welcome on GitHub at https://github.com/magynhard/curly-bracket-parser. This project is intended to be a safe, welcoming space for collaboration, and contributors are expected to adhere to the [Contributor Covenant](http://contributor-covenant.org) code of conduct.
