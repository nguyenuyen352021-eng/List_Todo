// React Native 0.88's framework swap scripts can leave partial Pods behind
// after ENOTEMPTY or an interrupted build. Keep this fix across npm installs.
const fs = require('node:fs');
const path = require('node:path');

const definitions = [
  {
    script: 'third-party-podspecs/replace_dependencies_version.js',
    framework:
      'ReactNativeDependencies/framework/packages/react-native/ReactNativeDependencies.xcframework',
    binary: 'ReactNativeDependencies',
    replace: 'replaceRNDepsConfiguration',
  },
  {
    script: 'sdks/hermes-engine/utils/replace_hermes_version.js',
    framework:
      'hermes-engine/destroot/Library/Frameworks/universal/hermesvm.xcframework',
    binary: 'hermesvm',
    replace: 'replaceHermesConfiguration',
  },
  {
    script: 'scripts/replace-rncore-version.js',
    framework: 'React-Core-prebuilt/React.xcframework',
    binary: 'React',
    replace: 'replaceRNCoreConfiguration',
  },
];

function patchScript(source, definition) {
  if (source.includes('// List_ToDo framework recovery')) return source;
  const anchor = '  const fileExists = fs.existsSync(LAST_BUILD_FILENAME);';
  const paths = [
    `${definition.framework}/Info.plist`,
    ...['ios-arm64', 'ios-arm64_x86_64-simulator'].map(
      slice =>
        `${definition.framework}/${slice}/${definition.binary}.framework/${definition.binary}`,
    ),
  ];
  if (!source.includes(anchor))
    throw new Error(`Unsupported RN script: ${definition.script}`);
  source = source.replace(
    anchor,
    `${anchor}
  // List_ToDo framework recovery: never trust a missing marker or partial extraction.
  if (!fileExists || !${JSON.stringify(
    paths,
  )}.every(file => fs.existsSync(file))) {
    return true;
  }`,
  );
  source = source.replaceAll(
    '{force: true, recursive: true}',
    '{force: true, recursive: true, maxRetries: 10, retryDelay: 200}',
  );
  // Invalidate the old configuration before touching any framework contents.
  const swap = `  ${definition.replace}(configuration, version, podsRoot);`;
  if (!source.includes(swap))
    throw new Error(`Missing swap call: ${definition.script}`);
  source = source.replace(
    swap,
    `  fs.writeFileSync(LAST_BUILD_FILENAME, 'in-progress');\n${swap}`,
  );
  if (definition.binary === 'ReactNativeDependencies') {
    const extraction = `  spawnSync('tar', ['-xf', tarballURLPath, '-C', finalLocation], {
    stdio: 'inherit',
  });`;
    if (!source.includes(extraction))
      throw new Error('Unsupported RNDeps tar extraction');
    source = source.replace(
      extraction,
      `  const extraction = spawnSync('tar', ['-xf', tarballURLPath, '-C', finalLocation], {
    stdio: 'inherit',
  });
  if (extraction.status !== 0) {
    throw new Error('RNDeps extraction failed: ' + (extraction.error?.message ?? extraction.status));
  }`,
    );
  }
  return source;
}

function patchAll() {
  const root = path.dirname(require.resolve('react-native/package.json'));
  for (const definition of definitions) {
    const file = path.join(root, definition.script);
    const source = fs.readFileSync(file, 'utf8');
    const patched = patchScript(source, definition);
    if (patched !== source) fs.writeFileSync(file, patched);
    console.log(`Checked iOS framework recovery: ${definition.binary}`);
  }
}

if (require.main === module) patchAll();
module.exports = { definitions, patchScript, patchAll };
