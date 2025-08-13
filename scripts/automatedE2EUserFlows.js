#!/usr/bin/env node
import {
  createScriptRunner,
  getScriptPaths,
  logger,
  pathJoin,
  runCommand
} from './reusableBuildScriptUtility.js';
const { ROOT_DIR } = getScriptPaths();
const runner = createScriptRunner('E2E Test Runner');
const testEndToEndUserFlows = runner.wrap(async function() {
  runner.start('🎭 Running end-to-end user flow tests with Playwright...');
  logger.info('📦 Ensuring Playwright browsers are installed...');
  await runCommand('npx', ['playwright', 'install'], 'Installing Playwright browsers');
  logger.info('🧪 Running e2e tests...');
  await runCommand('node', [
    '--test',
    'src/**/*.e2e.js',
    'docs/**/*.e2e.js',
    '--test-reporter=spec'
  ], 'Running e2e tests');
  runner.success();
});
async function runSpecificE2ETests() {
  const testPatterns = [
    'src/**/*.e2e.js',
    'docs/**/*.e2e.js'
  ];
  for (const pattern of testPatterns) {
    console.info(`🔍 Running tests matching pattern: ${pattern}`);
    try {
      await runCommand('node', [
        '--test',
        pattern,
        '--test-reporter=spec'
      ], `E2E tests for ${pattern}`);
    } catch (error) {
      console.error(`❌ Tests failed for pattern ${pattern}:`, error.message);
      throw error;
    }
  }
}
const runE2EWithEnvironment = runner.wrap(async function() {
  logger.info('🌍 Setting up test environment...');
  process.env.NODE_ENV = 'test';
  process.env.E2E_TEST = 'true';
  process.env.PLAYWRIGHT_BROWSERS_PATH = pathJoin(ROOT_DIR, '.playwright');
  await testEndToEndUserFlows();
});
if (process.argv.includes('--with-env')) {
  runE2EWithEnvironment();
} else if (process.argv.includes('--pattern')) {
  runSpecificE2ETests();
} else {
  testEndToEndUserFlows();
}
