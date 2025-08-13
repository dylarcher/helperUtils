#!/usr/bin/env node
import {
  createScriptRunner,
  directoryExists,
  findFilesWithExtensions,
  getScriptPaths,
  logger,
  pathJoin,
  pathRelative,
  processFiles,
  readFile,
  runCommand,
  simpleMinify,
  writeFile
} from './reusableBuildScriptUtility.js';

const { ROOT_DIR, DIST_DIR, LIB_DIR } = getScriptPaths();
const runner = createScriptRunner('File Optimizer');

const optimizeLibrarySourceFiles = runner.wrap(async function() {
  runner.start('⚡ Optimizing and minifying generated files...');

  const distExists = await directoryExists(DIST_DIR);
  if (!distExists) {
    logger.info('📁 No dist directory found - run build first');
    return;
  }

  // Optimize files in dist/GenX/** (all library files)
  const libExists = await directoryExists(LIB_DIR);
  if (libExists) {
    let libFiles = await findFilesWithExtensions(LIB_DIR, ['.js'], {
      includeMinified: false
    });
    await processFiles(libFiles, optimizeFile, 'Optimizing library files in dist/GenX');
  }

  // Optimize main GenX variant files in dist/ root
  let rootFiles = await findFilesWithExtensions(DIST_DIR, ['.js', '.mjs', '.cjs'], {
    includeMinified: false
  });

  // Only process files that start with "GenX" in the root
  rootFiles = rootFiles.filter(file => {
    const fileName = file.split('/').pop();
    return fileName.startsWith('GenX.');
  });

  await processFiles(rootFiles, optimizeFile, 'Optimizing GenX variant files');

  runner.success();
});

async function optimizeFile(filePath) {
  try {
    const content = await readFile(filePath, 'utf-8');

    try {
      await runCommand('npx', ['swc', filePath, '-o', filePath, '--config-file', pathJoin(ROOT_DIR, '.swcrc')],
        `SWC optimization for ${filePath}`, { stdio: 'pipe' }, process.env);
    } catch (swcError) {
      logger.warning(`SWC optimization failed for ${filePath}: ${swcError.message}`);
      const minified = simpleMinify(content);
      await writeFile(filePath, minified);
    }

    logger.optimized(pathRelative(ROOT_DIR, filePath));
  } catch (error) {
    logger.warning(`Error optimizing ${filePath}: ${error.message}`);
  }
}

optimizeLibrarySourceFiles();
