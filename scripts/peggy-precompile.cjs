const peggy = require('peggy');

function precompilePeggy(source) {
    const grammar = source.match(/const grammars\s*=\s*String\.raw`([\s\S]*?)`;/);
    if (!grammar) return null;

    const generate = /\bpeggy\.generate\(\s*grammars\s*\)/g;
    const calls = [...source.matchAll(generate)];
    const peggyImport = /^import\s+peggy\s+from\s+['"]peggy['"];?\s*$/m;
    if (calls.length !== 1 || !peggyImport.test(source)) {
        throw new Error('Unsupported Peggy module structure');
    }
    const parserSource = peggy.generate(grammar[1], { output: 'source', format: 'commonjs' });
    const parserExpression = `(function() { var module = { exports: {} }; var exports = module.exports;\n${parserSource}\nreturn module.exports; })()`;
    return source.replace(grammar[0], '').replace(peggyImport, '').replace(generate, () => parserExpression);
}

module.exports = { precompilePeggy };
