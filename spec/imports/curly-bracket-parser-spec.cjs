/**
 * Test isolated CommonJS import dependencies (cjs)
 */
const CurlyBracketParser = require('../../src/curly-bracket-parser/curly-bracket-parser.js');

describe('CurlyBracketParser (CJS import)', () => {
    it('parses variables via CommonJS require', () => {
        expect(CurlyBracketParser.parse('This is a module {{test}}', { test: 'JavaScript test' }, 'throw'))
            .toEqual('This is a module JavaScript test');
    });
});
