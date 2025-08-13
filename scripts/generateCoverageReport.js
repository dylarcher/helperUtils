#!/usr/bin/env node
import { rm } from 'fs/promises';
import {
  createScriptRunner,
  directoryExists,
  getScriptPaths,
  logger,
  pathJoin,
  readFile,
  runCommand
} from './reusableBuildScriptUtility.js';
const { ROOT_DIR } = getScriptPaths();
const runner = createScriptRunner('Coverage Analyzer');

async function cleanPreviousCoverageReports() {
  const distPath = pathJoin(ROOT_DIR, 'dist');
  const coverageReportPath = pathJoin(distPath, 'reports');

  try {
    if (await directoryExists(coverageReportPath)) {
      logger.info('🧹 Cleaning previous coverage reports...');
      await rm(coverageReportPath, { recursive: true });
      logger.info('✅ Previous coverage reports cleaned');
    }
  } catch (error) {
    // If directory doesn't exist or other errors, just continue
    logger.info('📁 No previous coverage reports to clean');
  }
}
const testCoverageThresholdsReport = runner.wrap(async function () {
  runner.start('📊 Running test coverage analysis with threshold reporting...');
  await cleanPreviousCoverageReports();
  logger.info('📝 Skipping TypeScript type checking (temporarily disabled)...');
  logger.info('📊 Printing test assertions information...');
  logger.info('ℹ️  Console assertions are enabled for coverage analysis');
  logger.info('📈 Running coverage analysis with c8...');
  await runCommand('npx', [
    'c8',
    '--config', '.c8rc',
    '--reporter=html',
    '--reporter=text',
    '--reporter=json-summary',
    '--',
    'npm', 'test'
  ], 'Coverage analysis with c8', {
    envVars: { ENABLE_CONSOLE_ASSERTIONS: 'true' }
  });
  runner.success('Coverage analysis completed successfully!');
  logger.info('📋 Coverage report generated - check dist/reports/ directory for detailed results');
});
async function runDetailedCoverageAnalysis() {
  console.info('🔍 Running detailed coverage analysis...');
  await cleanPreviousCoverageReports();
  try {
    await runCommand('npx', [
      'c8',
      '--config', '.c8rc',
      '--reporter=html',
      '--reporter=text',
      '--reporter=json-summary',
      '--',
      'npm', 'test'
    ], 'Detailed coverage analysis', {
      ENABLE_CONSOLE_ASSERTIONS: 'true'
    });
    console.info('📊 Coverage reports generated:');
    console.info('  • HTML report: dist/reports/index.html');
    console.info('  • JSON summary: dist/reports/coverage-summary.json');
    console.info('  • Text report: printed above');
  } catch (error) {
    console.error('❌ Detailed coverage analysis failed:', error);
    throw error;
  }
}
async function validateCoverageThresholds() {
  console.info('📏 Validating coverage thresholds against .c8rc configuration...');
  try {
    const c8Config = JSON.parse(await readFile(pathJoin(ROOT_DIR, '.c8rc'), 'utf-8'));
    logger.info('🎯 Coverage thresholds:');
    if (c8Config.threshold) {
      if (c8Config.threshold.lines) {
        logger.info(`  • Lines: ${c8Config.threshold.lines.join('% - ')}%`);
      }
      if (c8Config.threshold.branches) {
        logger.info(`  • Branches: ${c8Config.threshold.branches.join('% - ')}%`);
      }
      if (c8Config.threshold.functions) {
        logger.info(`  • Functions: ${c8Config.threshold.functions.join('% - ')}%`);
      }
      if (c8Config.threshold.statements) {
        logger.info(`  • Statements: ${c8Config.threshold.statements.join('% - ')}%`);
      }
    }
  } catch (error) {
    console.error('❌ Coverage threshold validation failed:', error);
    throw error;
  }
}
async function generateMonocartReport() {
  console.info('🎨 Generating enhanced coverage report with monocart...');
  await cleanPreviousCoverageReports();
  try {
    await runCommand('npx', [
      'c8',
      '--experimental-monocart',
      '--reporter=monocart',
      '--',
      'npm', 'test'
    ], 'Monocart coverage report', {
      ENABLE_CONSOLE_ASSERTIONS: 'true'
    });
    console.info('📊 Enhanced monocart coverage report generated');
  } catch (error) {
    console.warn('⚠️  Monocart report generation failed, falling back to standard coverage');
    await testCoverageThresholdsReport();
  }
}
if (process.argv.includes('--detailed')) {
  runDetailedCoverageAnalysis();
} else if (process.argv.includes('--validate-thresholds')) {
  validateCoverageThresholds();
} else if (process.argv.includes('--monocart')) {
  generateMonocartReport();
} else {
  testCoverageThresholdsReport();
}
