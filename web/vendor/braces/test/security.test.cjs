'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const braces = require('..');
const tooDeep = error => error instanceof SyntaxError && error.code === 'BRACES_MAX_DEPTH';
const nested = (open, close, n = 4500) => open.repeat(n) + 'x' + close.repeat(n);

for (const method of ['parse', 'compile', 'expand', 'stringify']) {
  test(`${method} rejects deeply nested braces and parentheses before stack exhaustion`, () => {
    for (const pattern of [nested('{', '}'), nested('(', ')'), nested('{(', ')}', 2000)]) {
      assert.throws(() => braces[method](pattern), tooDeep);
    }
  });
}

test('parser guards its internal range-to-stringify path', () => {
  assert.throws(() => braces.parse('{1..' + nested('(', ')') + ',z}'), tooDeep);
});

test('public entry points and options cannot bypass the hard bound', () => {
  const pattern = nested('{', '}');
  for (const run of [() => braces(pattern), () => braces.create(pattern),
    () => braces([pattern]), () => braces(pattern, { expand: true, maxDepth: Infinity, maxLength: Infinity })]) {
    assert.throws(run, tooDeep);
  }
});

for (const method of ['compile', 'expand', 'stringify']) {
  test(`${method} guards direct AST and internal-module entry points`, () => {
    for (const run of [ast => braces[method](ast), ast => require('../lib/' + method)(ast)]) {
      let node = { type: 'root', nodes: [] };
      const ast = node;
      for (let i = 0; i < 4500; i++) {
        const child = { type: 'paren', nodes: [], parent: node };
        node.nodes.push(child);
        node = child;
      }
      node.nodes.push({ type: 'text', value: 'x' });
      assert.throws(() => run(ast), tooDeep);
    }
  });
}

test('AST node cycles and expand parent cycles terminate with the same bounded error', () => {
  for (const method of ['compile', 'expand', 'stringify']) {
    const ast = { type: 'root', nodes: [] };
    ast.nodes.push(ast);
    assert.throws(() => braces[method](ast), tooDeep);
  }
  const ast = { type: 'paren', nodes: [] };
  ast.parent = ast;
  assert.throws(() => braces.expand(ast), tooDeep);
});

test('ordinary alternatives, ranges, nested alternatives and AST round trips remain intact', () => {
  assert.deepEqual(braces.expand('src/{app,lib}/**/*.{ts,tsx}'), [
    'src/app/**/*.ts', 'src/app/**/*.tsx', 'src/lib/**/*.ts', 'src/lib/**/*.tsx',
  ]);
  assert.deepEqual(braces.expand('x{01..05..2}'), ['x01', 'x03', 'x05']);
  assert.deepEqual(braces.expand('{a,{b,c}}'), ['a', 'b', 'c']);
  assert.equal(braces.compile('src/{a,b}.js'), 'src/(a|b).js');
  assert.equal(braces.stringify(braces.parse('src/{a,b}.js')), 'src/{a,b}.js');
  const ordinary = nested('{', '}', 32);
  assert.equal(braces.stringify(braces.parse(ordinary)), ordinary);
});

test('escaped, quoted and bracket-literal delimiters do not consume nesting', () => {
  for (const pattern of ['\\{'.repeat(1000), '"' + '{'.repeat(1000) + '"', '[' + '{'.repeat(1000) + ']']) {
    assert.doesNotThrow(() => braces.compile(pattern));
  }
  assert.throws(() => braces.expand('{1..1001}'), /range limit/);
});
