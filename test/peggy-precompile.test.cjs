const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const esbuild = require('esbuild');
const { precompilePeggy } = require('../scripts/peggy-precompile.cjs');

test('precompiled parser retains exports and parse options from the upstream module', () => {
    const source = `
import peggy from 'peggy';
const grammars = String.raw\`start = value:$[a-z]+ { return options.decorate(value); }\`;
export function decorate(value) { return value.toUpperCase(); }
let parser;
export default function getParser() {
    if (!parser) {
        const generated = peggy.generate(grammars);
        parser = { parse: input => generated.parse(input, { decorate }) };
    }
    return parser;
}`;
    const compiled = esbuild.transformSync(precompilePeggy(source), { format: 'cjs' }).code;
    const module = { exports: {} };
    vm.runInNewContext(compiled, { module, exports: module.exports });
    assert.equal(module.exports.decorate('abc'), 'ABC');
    assert.equal(module.exports.default().parse('abc'), 'ABC');
    assert.equal(module.exports.default(), module.exports.default());
});

test('unexpected generator changes fail instead of silently dropping parser behavior', () => {
    assert.throws(() => precompilePeggy("import peggy from 'peggy';\nconst grammars = String.raw`start = 'a'`;\npeggy.generate(grammars, {});"), /Unsupported Peggy module structure/);
});
