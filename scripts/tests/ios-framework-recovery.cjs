const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { definitions, patchScript } = require('../patch-ios-frameworks.cjs');
const rn = path.dirname(require.resolve('react-native/package.json'));

for (const definition of definitions) {
  const source = fs.readFileSync(path.join(rn, definition.script), 'utf8');
  test(`${definition.binary}: patch remains idempotent`, () => {
    assert.equal(patchScript(source, definition), source);
    assert.match(source, /maxRetries: 10, retryDelay: 200/);
  });
  test(`${definition.binary}: recovers partial frameworks and unknown configurations`, () => {
    const prefix = source.slice(
      0,
      source.indexOf(`function ${definition.replace}`),
    );
    const functionName = prefix.match(/function (shouldReplace\w+)/)[1];
    for (const [marker, partial, expected] of [
      [null, false, true],
      ['Debug', true, true],
      ['Debug', false, false],
      ['Release', false, true],
      ['in-progress', false, true],
    ]) {
      const fakeFs = {
        existsSync: file =>
          file.endsWith('.last_build_configuration')
            ? marker !== null
            : !partial,
        readFileSync: () => Buffer.from(marker ?? ''),
      };
      const context = vm.createContext({
        console: { log() {} },
        require: name =>
          ['fs', 'node:fs'].includes(name) ? fakeFs : require(name),
      });
      vm.runInContext(prefix, context);
      assert.equal(
        context[functionName]('Debug'),
        expected,
        `marker=${marker}, partial=${partial}`,
      );
    }
  });
}

test('RNDeps does not mark a failed extraction as a successful Debug build', () => {
  const definition = definitions[0];
  const source = fs.readFileSync(path.join(rn, definition.script), 'utf8');
  const prefix = source.slice(0, source.indexOf('// This script is executed'));
  const writes = [];
  const fakeFs = {
    existsSync: () => true,
    readFileSync: () => Buffer.from('Release'),
    writeFileSync: (_file, contents) => writes.push(contents),
    rmSync() {},
    mkdirSync() {},
  };
  const context = vm.createContext({
    console: { log() {} },
    require: name => {
      if (name === 'node:fs') return fakeFs;
      if (name === 'node:child_process')
        return { spawnSync: () => ({ status: 1 }) };
      return require(name);
    },
  });
  vm.runInContext(prefix, context);
  assert.throws(
    () => context.main('Debug', '0.88.1', '/pods'),
    /RNDeps extraction failed/,
  );
  assert.deepEqual(writes, ['in-progress']);
});
