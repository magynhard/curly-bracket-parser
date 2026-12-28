/**
 * documentation generation script
 */
const fs = require('fs');
const { execFileSync } = require('child_process');

function generateDoc() {
    const doc_file = './doc/curly-bracket-parser.jsdoc.md';
    const cli_path = './node_modules/jsdoc-to-markdown/bin/cli.js';
    const output = execFileSync(process.execPath, [cli_path, '--files', './src/curly-bracket-parser/curly-bracket-parser.js'], {
        encoding: 'utf8',
    });
    fs.writeFileSync(doc_file, beautifyDoc(output), 'utf8');
}

function beautifyDoc(data) {
    const kind_line_regex = /^[\n\r]\*\*Kind[^\n\r]*[\n\r]/gms;
    const arrow_right_char_regex = /⇒/g;
    return data
        .replace(kind_line_regex, '')
        .replace(arrow_right_char_regex, '&rarr;');
}

console.log('Generate documentation ...');
generateDoc();
