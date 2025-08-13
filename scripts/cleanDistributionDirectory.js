#!/usr/bin/env node
import {
  createScriptRunner,
  directoryExists,
  getScriptPaths,
  logger,
  removeDirectoryRecursive
} from './reusableBuildScriptUtility.js';
const { DIST_DIR } = getScriptPaths();
const runner = createScriptRunner('File Sanitizer');
const cleanDistributionDirectory = runner.wrap(async function () {
  runner.start('🧹 Sanitizing distributed files...');
  const TMP_DIR = `${process.cwd()}/.tmp`;
  const tmpExists = await directoryExists(TMP_DIR);
  if (tmpExists) {
    await removeDirectoryRecursive(TMP_DIR);
    logger.info('🗑️ .tmp directory cleaned');
  }
  const distExists = await directoryExists(DIST_DIR);
  if (!distExists) {
    logger.info('📁 No dist directory found - nothing to clean');
    return;
  }
  await removeDirectoryRecursive(DIST_DIR);
  runner.success('All distributed files sanitized successfully!');
});
cleanDistributionDirectory();
