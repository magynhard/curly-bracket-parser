/**
 * Test isolated ESM import dependencies (mjs)
 */
import { describe, it, expect } from 'vitest';
import CurlyBracketParser from '../../src/curly-bracket-parser/curly-bracket-parser.js';

describe('CurlyBracketParser (ESM import)', () => {
    it('parses variables via ESM default import', () => {
        expect(CurlyBracketParser.parse('This is a module {{test}}', { test: 'JavaScript test' }, 'throw'))
            .toEqual('This is a module JavaScript test');
    });
});
