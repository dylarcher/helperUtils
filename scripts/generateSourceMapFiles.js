#!/usr/bin/env node
import {
  addSourceMapReference,
  basename,
  createBasicSourceMap,
  createScriptRunner,
  directoryExists,
  fileExists,
  findFilesWithExtensions,
  getScriptPaths,
  logger,
  pathJoin,
  pathRelative,
  processFiles,
  readFile,
  runCommand,
  writeFile
} from './reusableBuildScriptUtility.js';
const { ROOT_DIR, SRC_DIR, DIST_DIR } = getScriptPaths();
const runner = createScriptRunner('Source Maps Generator');
const generateSourceMaps = runner.wrap(async function() {
  runner.start('🗺️  Generating source maps for distribution files...');
  const distExists = await directoryExists(DIST_DIR);
  if (!distExists) {
    logger.info('📁 No dist directory found - run build first');
    return;
  }
  const jsFiles = await findFilesWithExtensions(DIST_DIR, ['.js', '.mjs', '.cjs'], {
    includeMinified: false
  });
  await processFiles(jsFiles.filter(file => !file.includes('.map')), generateSourceMapForFile, 'Generating source maps');
  runner.success();
});
async function generateSourceMapForFile(filePath) {
  try {
    const fileName = basename(filePath);
    const sourceMapPath = filePath + '.map';
    const relativePath = pathRelative(DIST_DIR, filePath);

    // Handle main GenX files that are based on src/index.js
    let sourceFile;
    if (fileName.startsWith('GenX.') && (fileName.endsWith('.js') || fileName.endsWith('.mjs') || fileName.endsWith('.cjs'))) {
      sourceFile = pathJoin(SRC_DIR, 'index.js');
    } else if (fileName.startsWith('GenX.') && (fileName.includes('.amd.js') || fileName.includes('.system.js') || fileName.includes('.umd.js'))) {
      sourceFile = pathJoin(SRC_DIR, 'index.js');
    } else {
      // Handle bundled directory files (async.js, core.js, etc.)
      sourceFile = pathJoin(SRC_DIR, relativePath);
      if (filePath.endsWith('.cjs')) {
        sourceFile = sourceFile.replace('.cjs', '.js');
      } else if (filePath.endsWith('.mjs')) {
        sourceFile = sourceFile.replace('.mjs', '.js');
      }
    }
    const sourceExists = await fileExists(sourceFile);
    if (!sourceExists) {
      logger.warning(`Source file not found for ${fileName}, skipping source map`);
      return;
    }
    try {
      const swcArgs = [
        'swc', sourceFile,
        '-o', filePath,
        '--source-maps', 'true',
        '--config-file', pathJoin(ROOT_DIR, '.swcrc')
      ];
      await runCommand('npx', swcArgs, `SWC source map generation for ${fileName}`, { stdio: 'pipe' }, process.env);
    } catch (swcError) {
      logger.warning(`SWC source map generation failed for ${fileName}: ${swcError.message}`);
      const sourceContent = await readFile(sourceFile, 'utf-8');
      const sourceMap = createBasicSourceMap(filePath, sourceFile, fileName, sourceContent);
      await writeFile(sourceMapPath, JSON.stringify(sourceMap, null, 2));
      await addSourceMapReference(filePath, sourceMapPath);
    }
    logger.info(`  🗺️  Generated source map: ${pathRelative(ROOT_DIR, sourceMapPath)}`);
  } catch (error) {
    logger.warning(`Error generating source map for ${filePath}: ${error.message}`);
  }
}
generateSourceMaps();
