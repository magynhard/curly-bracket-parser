/**
 * Build script for curly-bracket-parser browser bundles.
 *
 * Usage:
 *   node scripts/build.js          # build dist/ without changing version
 *   node scripts/build.js --bump   # bump patch version in package.json & source, then build dist/
 */
const fs = require('fs');
const LuckyCase = require('lucky-case');
const chalk = require('chalk');
const { minify } = require('terser');

const should_bump = process.argv.includes('--bump');
const build_destination_dir = './dist/';

const build_exclusion_markers = [
    /\/\/<!-- MODULE -->\/\/(.*?)\/\/<!-- \/MODULE -->\/\//gs,
    /\/\/<!-- DOC -->\/\/(.*?)\/\/<!-- \/DOC -->\/\//gs,
];

const version_regex = /"version":\s*"([^"]*)"/sgm;

const release_header_template = `/**
 * curly-bracket-parser
 *
 * Simple parser to replace variables inside templates/strings and files
 *
 * @version {{version}}
 * @date {{date}}
 * @link https://github.com/magynhard/curly-bracket-parser
 * @author Matthäus J. N. Beyrle
 * @copyright Matthäus J. N. Beyrle
 */
`;

const error_source_files = [
    './src/curly-bracket-parser/custom-errors/circular-reference-error.js',
    './src/curly-bracket-parser/custom-errors/file-not-retrieved-error.js',
    './src/curly-bracket-parser/custom-errors/filter-already-registered-error.js',
    './src/curly-bracket-parser/custom-errors/invalid-filter-error.js',
    './src/curly-bracket-parser/custom-errors/invalid-tree-variable-string-error.js',
    './src/curly-bracket-parser/custom-errors/invalid-variable-error.js',
    './src/curly-bracket-parser/custom-errors/tree-variable-not-found-error.js',
    './src/curly-bracket-parser/custom-errors/unresolved-variables-error.js',
    './src/curly-bracket-parser/custom-errors/variable-already-registered-error.js',
];

const builds = {
    default: {
        destination_file: build_destination_dir + 'curly-bracket-parser.js',
        destination_min_file: build_destination_dir + 'curly-bracket-parser.min.js',
        source_files: [
            './src/curly-bracket-parser/curly-bracket-parser.js',
            ...error_source_files,
        ],
    },
    bundle: {
        destination_file: build_destination_dir + 'curly-bracket-parser.bundle.js',
        destination_min_file: build_destination_dir + 'curly-bracket-parser.bundle.min.js',
        source_files: [
            './src/curly-bracket-parser/curly-bracket-parser.js',
            ...error_source_files,
            './node_modules/lucky-case/dist/lucky-case.js',
            './node_modules/typifier/dist/typifier.js',
        ],
    },
};

function version() {
    const package_json = fs.readFileSync('./package.json', 'utf8');
    version_regex.lastIndex = 0;
    return version_regex.exec(package_json)[1];
}

function releaseTemplate() {
    return release_header_template
        .replace('{{version}}', version())
        .replace('{{date}}', new Date().toISOString());
}

function updateJsProjectVersion() {
    const split_version = version().split('.');
    split_version[split_version.length - 1] = parseInt(split_version[split_version.length - 1], 10) + 1;
    const new_version = split_version.join('.');
    let package_json = fs.readFileSync('./package.json', 'utf8');
    package_json = package_json.replace(version_regex, `"version": "${new_version}"`);
    fs.writeFileSync('./package.json', package_json, 'utf8');
    let project_js = fs.readFileSync('./src/curly-bracket-parser/curly-bracket-parser.js', 'utf8');
    project_js = project_js.replace(/CurlyBracketParser\._version\s*=\s*['"][^'"]+['"];/gm, `CurlyBracketParser._version = '${new_version}';`);
    fs.writeFileSync('./src/curly-bracket-parser/curly-bracket-parser.js', project_js, 'utf8');
    return new_version;
}

async function main() {
    console.log(chalk.yellow('###################################'));
    console.log(chalk.yellow('# CurlyBracketParser build script'));
    console.log(chalk.yellow('###################################'));
    if (should_bump) {
        console.log(`Updating version from ${version()} ...`);
        console.log(`... to version ${updateJsProjectVersion()}`);
    } else {
        console.log(`Building version ${version()} (no version bump)`);
    }
    console.log();
    console.log('Building JS ...');
    fs.mkdirSync(build_destination_dir, { recursive: true });
    for (const build_key of Object.keys(builds)) {
        const build = builds[build_key];
        console.log(` ${chalk.yellow('-')} ${LuckyCase.toSentenceCase(build_key)} ...`);
        console.log(`${chalk.yellow('    - bundle and minify with terser')} ...`);
        let final_file = '';
        build.source_files.forEach((source_file) => {
            final_file += fs.readFileSync(source_file, 'utf8') + '\n';
        });
        build_exclusion_markers.forEach((regex) => {
            final_file = final_file.replace(regex, '');
        });
        const header = releaseTemplate();
        fs.writeFileSync(build.destination_file, header + final_file, 'utf8');

        const minified = await minify(final_file, {
            ecma: 2018,
            keep_classnames: true,
            format: { comments: false },
        });
        if (minified.error) {
            throw minified.error;
        }
        fs.writeFileSync(build.destination_min_file, header + minified.code, 'utf8');
    }
    console.log(chalk.green('All done!'));
}

main().catch((err) => {
    console.error(chalk.red(err.stack || err));
    process.exit(1);
});
