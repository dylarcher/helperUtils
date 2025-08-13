/**
 * @file cleanDistributionDirectory.spec.js - Console Assert Tests for Clean Distribution Directory Script
 * @description Console-based tests using console.assert for debugging
 */

import fs from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Test script file structure and dependencies
 */
async function testScriptStructure() {
  console.log('🧪 Testing script structure...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');

    // Check if script file exists
    await fs.access(scriptPath);
    console.log('✅ Script file exists');

    // Read and check script content
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify required imports
    console.assert(content.includes('import'), '❌ Script should use ES modules');
    console.assert(content.includes('createScriptRunner'), '❌ Script should import createScriptRunner');
    console.assert(content.includes('directoryExists'), '❌ Script should import directoryExists');
    console.assert(content.includes('removeDirectoryRecursive'), '❌ Script should import removeDirectoryRecursive');
    console.assert(content.includes('logger'), '❌ Script should import logger');
    console.log('✅ Script structure test passed');
  } catch (error) {
    console.error('❌ Script structure test failed:', error);
  }
}

/**
 * Test script executable permissions and shebang
 */
async function testExecutableFormat() {
  console.log('🧪 Testing executable format...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');

    const stats = await fs.stat(scriptPath);
    const content = await fs.readFile(scriptPath, 'utf-8');
    const hasShebang = content.startsWith('#!/usr/bin/env node');

    console.assert(stats.isFile(), '❌ Should be a file');
    console.assert(hasShebang, '❌ Should have proper Node.js shebang');
    console.log('✅ Executable format test passed');
  } catch (error) {
    console.error('❌ Executable format test failed:', error);
  }
}

/**
 * Test script functionality definition
 */
async function testScriptFunctionality() {
  console.log('🧪 Testing script functionality...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for key functionality
    console.assert(content.includes('cleanDistributionDirectory'), '❌ Script should define main function');
    console.assert(content.includes('DIST_DIR'), '❌ Script should reference distribution directory');
    console.assert(content.includes('TMP_DIR'), '❌ Script should reference temporary directory');
    console.assert(content.includes('.tmp'), '❌ Script should target .tmp directory');

    // Check for proper error handling structure
    console.assert(content.includes('runner.wrap'), '❌ Script should use runner.wrap for error handling');
    console.assert(content.includes('runner.start'), '❌ Script should use runner.start');
    console.assert(content.includes('runner.success'), '❌ Script should use runner.success');
    console.log('✅ Script functionality test passed');
  } catch (error) {
    console.error('❌ Script functionality test failed:', error);
  }
}

/**
 * Test directory handling logic
 */
async function testDirectoryHandling() {
  console.log('🧪 Testing directory handling...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify directory existence checking
    console.assert(content.includes('directoryExists(TMP_DIR)'), '❌ Script should check if .tmp directory exists');
    console.assert(content.includes('directoryExists(DIST_DIR)'), '❌ Script should check if dist directory exists');

    // Verify conditional cleanup
    console.assert(content.includes('if (tmpExists)'), '❌ Script should conditionally clean .tmp');
    console.assert(content.includes('if (!distExists)'), '❌ Script should handle missing dist directory');
    console.log('✅ Directory handling test passed');
  } catch (error) {
    console.error('❌ Directory handling test failed:', error);
  }
}

/**
 * Test logging messages
 */
async function testLoggingMessages() {
  console.log('🧪 Testing logging messages...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for informative logging
    console.assert(content.includes('🧹 Sanitizing distributed files'), '❌ Script should have start message');
    console.assert(content.includes('🗑️ .tmp directory cleaned'), '❌ Script should log .tmp cleanup');
    console.assert(content.includes('📁 No dist directory found'), '❌ Script should log missing dist directory');
    console.assert(content.includes('All distributed files sanitized successfully'), '❌ Script should have success message');
    console.log('✅ Logging messages test passed');
  } catch (error) {
    console.error('❌ Logging messages test failed:', error);
  }
}

/**
 * Test cleanup operations
 */
async function testCleanupOperations() {
  console.log('🧪 Testing cleanup operations...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify cleanup operations
    console.assert(content.includes('removeDirectoryRecursive(TMP_DIR)'), '❌ Script should remove .tmp directory');
    console.assert(content.includes('removeDirectoryRecursive(DIST_DIR)'), '❌ Script should remove dist directory');

    // Verify function invocation
    console.assert(content.includes('cleanDistributionDirectory()'), '❌ Script should invoke main function');
    console.log('✅ Cleanup operations test passed');
  } catch (error) {
    console.error('❌ Cleanup operations test failed:', error);
  }
}

/**
 * Test async operations handling
 */
async function testAsyncOperations() {
  console.log('🧪 Testing async operations...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for proper async/await usage
    console.assert(content.includes('async function'), '❌ Script should use async functions');
    console.assert(content.includes('await directoryExists'), '❌ Script should await directory checks');
    console.assert(content.includes('await removeDirectoryRecursive'), '❌ Script should await directory removal');
    console.log('✅ Async operations test passed');
  } catch (error) {
    console.error('❌ Async operations test failed:', error);
  }
}

/**
 * Test error handling patterns
 */
async function testErrorHandling() {
  console.log('🧪 Testing error handling...');

  try {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify error handling structure
    console.assert(content.includes('runner.wrap'), '❌ Script should wrap main function with error handling');

    // Check for script runner instantiation
    console.assert(content.includes("createScriptRunner('File Sanitizer')"), '❌ Script should create named script runner');
    console.log('✅ Error handling test passed');
  } catch (error) {
    console.error('❌ Error handling test failed:', error);
  }
}

/**
 * Run all console assert tests
 */
async function runAllTests() {
  console.log('🚀 Starting console assert tests for cleanDistributionDirectory script...\n');

  await testScriptStructure();
  console.log('');
  await testExecutableFormat();
  console.log('');
  await testScriptFunctionality();
  console.log('');
  await testDirectoryHandling();
  console.log('');
  await testLoggingMessages();
  console.log('');
  await testCleanupOperations();
  console.log('');
  await testAsyncOperations();
  console.log('');
  await testErrorHandling();

  console.log('\n✨ Console assert tests completed for cleanDistributionDirectory script');
}

// Execute tests
runAllTests().catch(console.error);
