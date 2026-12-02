'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');

test('all transitive braces and selector-parser consumers resolve the patched copies', () => {
  const expectedBraces = require.resolve('./braces');
  for (const name of ['micromatch', 'chokidar']) {
    const consumer = createRequire(require.resolve(name));
    assert.equal(consumer.resolve('braces'), expectedBraces);
  }
  for (const name of ['tailwindcss', 'postcss-nested']) {
    const consumer = createRequire(require.resolve(name));
    assert.equal(consumer('postcss-selector-parser/package.json').version, '7.1.6');
    assert.equal(typeof consumer('postcss-selector-parser/dist/util/unesc').default, 'function');
  }
});

test('micromatch and fast-glob preserve real project patterns', async () => {
  const match = require('micromatch');
  assert.deepEqual(match(['app/a.ts', 'lib/b.tsx', 'lib/b.js'], '{app,lib}/**/*.{ts,tsx}'), ['app/a.ts', 'lib/b.tsx']);
  const files = await require('fast-glob')('vendor/braces/{index,lib/parse}.js', { cwd: path.resolve(__dirname, '..') });
  assert.deepEqual(files.sort(), ['vendor/braces/index.js', 'vendor/braces/lib/parse.js']);
});

test('Tailwind3 variants and postcss-nested remain compatible with selector-parser7', async () => {
  const postcss = require('postcss');
  const tailwind = require('tailwindcss');
  const result = await postcss([require("postcss-nested"), tailwind({
    content: [{ raw: 'hover:bg-red-500 [&>p]:text-blue-500 group-hover:block md:flex', extension: 'html' }],
    corePlugins: { preflight: false },
  })]).process('@tailwind utilities; .button { @apply px-4; &:hover { @apply text-blue-500; } }', { from: undefined });
  assert.match(result.css, /hover\\:bg-red-500:hover/);
  assert.match(result.css, /group:hover/);
  assert.match(result.css, /padding-left: 1rem/);
  assert.match(result.css, /\.button:hover/);
  assert.match(result.css, />p/);
  const nested = await postcss([require('postcss-nested')]).process('.a { &:is(.b, .c) { color: red } @media (width > 1px) { & > span { color: blue } } }', { from: undefined });
  assert.match(nested.css, /\.a:is\(\.b, .c\)/);
  assert.match(nested.css, /\.a > span/);
});

test('patched selector parser handles a long flat selector in a bounded subprocess', () => {
  const result = require('node:child_process').spawnSync(process.execPath, ['-e',
    "const p=require('postcss-selector-parser'); const s='.a'.repeat(200000); if(p().processSync(s)!==s) process.exit(1);"],
    { cwd: path.resolve(__dirname, '..'), timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr?.toString());
});


test('patched Zod bounds oversized constrained collections before visiting elements', () => {
  const { z } = require('zod');
  let reads = 0;
  const values = new Proxy(Array(100000).fill(null), {
    get(target, key, receiver) {
      if (typeof key === 'string' && /^[0-9]+$/.test(key)) reads++;
      return Reflect.get(target, key, receiver);
    },
  });
  const result = z.array(z.string()).max(5).safeParse(values);
  assert.equal(result.success, false);
  assert.ok(reads < 100, `Oversized collection visited ${reads} elements`);
  assert.deepEqual(z.array(z.string()).max(5).parse(['valid']), ['valid']);
});
