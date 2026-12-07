// Run explicitly when an interrupted build left native frameworks inconsistent.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { definitions, patchAll } = require('./patch-ios-frameworks.cjs');

patchAll();
const root = path.resolve(__dirname, '..');
const reactNative = path.dirname(require.resolve('react-native/package.json'));
const pods = path.join(root, 'ios', 'Pods');
const rnVersion = require('react-native/package.json').version;
const hermesVersion = fs
  .readFileSync(
    path.join(reactNative, 'sdks/hermes-engine/version.properties'),
    'utf8',
  )
  .match(/^HERMES_VERSION_NAME=(.+)$/m)?.[1]
  .trim();
const configuration = process.argv[2] ?? 'Debug';
if (!['Debug', 'Release'].includes(configuration))
  throw new Error('Use Debug or Release');
for (const definition of definitions) {
  const directory = definition.framework.split('/')[0];
  const version = definition.binary === 'hermesvm' ? hermesVersion : rnVersion;
  if (!version) throw new Error('Cannot determine framework version');
  fs.mkdirSync(path.join(pods, directory), { recursive: true });
  fs.writeFileSync(
    path.join(pods, directory, '.last_build_configuration'),
    'in-progress',
  );
  const result = spawnSync(
    process.execPath,
    [
      path.join(reactNative, definition.script),
      '-c',
      configuration,
      '-r',
      version,
      '-p',
      pods,
    ],
    { cwd: pods, stdio: 'inherit' },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
}
