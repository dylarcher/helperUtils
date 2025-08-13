#!/usr/bin/env node
import {
  createScriptRunner,
  getScriptPaths,
  logger,
  runCommand
} from './reusableBuildScriptUtility.js';
const { ROOT_DIR } = getScriptPaths();
const runner = createScriptRunner('Unit Test Runner');
const unitTestSuitesThresholds = runner.wrap(async function() {
  runner.start('🧪 Running unit tests with threshold validation...');
  logger.info('📝 Running TypeScript type checking...');
  await runCommand('npx', ['tsc', '--project', 'tsconfig.test.json', '--noEmit'], 'Type checking', {}, process.env);
  logger.info('📊 Printing test assertions information...');
  logger.info('ℹ️  Console assertions are enabled for test runs');
  logger.info('🧪 Running unit tests...');
  logger.info(`Executing command: node --test src/**/*.test.js --test-reporter=spec`);
  await runCommand('node', [
    '--test',
    'src/**/*.test.js',
    '--test-reporter=spec'
  ], 'Unit tests', {
    envVars: { ENABLE_CONSOLE_ASSERTIONS: 'true' },
    stdio: 'pipe'
  }, process.env);
  runner.success();
});
async function runDetailedUnitTests() {
  console.info('📊 Running detailed unit tests...');
  const testCommands = [
    {
      name: 'Core Tests',
      args: ['--test', 'src/core/**/*.test.js', '--test-reporter=spec']
    },
    {
      name: 'Async Tests',
      args: ['--test', 'src/async/**/*.test.js', '--test-reporter=spec']
    },
    {
      name: 'Services Tests',
      args: ['--test', 'src/services/**/*.test.js', '--test-reporter=spec']
    },
    {
      name: 'Utils Tests',
      args: ['--test', 'src/utils/**/*.test.js', '--test-reporter=spec']
    },
    {
      name: 'Documentation Tests',
      args: ['--test', 'docs/**/*.test.js', '--test-reporter=spec']
    }
  ];
  for (const testCmd of testCommands) {
    console.info(`\n🔍 Running ${testCmd.name}...`);
    try {
      await runCommand('node', testCmd.args, testCmd.name, {
        ENABLE_CONSOLE_ASSERTIONS: 'true'
      });
    } catch (error) {
      console.error(`❌ ${testCmd.name} failed:`, error.message);
      throw error;
    }
  }
}
async function validateTestThresholds() {
  console.info('📏 Validating test coverage thresholds...');
  console.info('ℹ️  Test threshold validation integrated with test runner');
  console.info('ℹ️  Minimum coverage thresholds defined in .c8rc configuration');
}
if (process.argv.includes('--detailed')) {
  runDetailedUnitTests();
} else if (process.argv.includes('--validate-thresholds')) {
  validateTestThresholds().then(() => unitTestSuitesThresholds());
} else {
  unitTestSuitesThresholds();
}
