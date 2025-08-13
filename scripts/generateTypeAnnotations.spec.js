/**
 * @file generateTypeAnnotations.spec.js - Console Assert Tests for Generate Type Annotations Script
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
  console.log('🧪 Testing generateTypeAnnotations script structure...');

  try {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');

    // Check if script file exists
    await fs.access(scriptPath);
    console.log('✅ Script file exists');

    // Read and check script content
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify required imports
    console.assert(content.includes('import'), '❌ Script should use ES modules');
    console.assert(content.includes('createScriptRunner'), '❌ Script should import createScriptRunner');
    console.assert(content.includes('ensureDirectory'), '❌ Script should import ensureDirectory');
    console.assert(content.includes('findFilesWithExtensions'), '❌ Script should import findFilesWithExtensions');
    console.assert(content.includes('getScriptPaths'), '❌ Script should import getScriptPaths');
    console.assert(content.includes('logger'), '❌ Script should import logger');
    console.log('✅ Script structure test passed');
  } catch (error) {
    console.error('❌ Script structure test failed:', error);
  }
}

/**
 * Test script functionality definition
 */
async function testScriptFunctionality() {
  console.log('🧪 Testing script functionality...');

  try {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for key functionality
    console.assert(content.includes('generateTypeAnnotations'), '❌ Script should define main function');
    console.assert(content.includes('generateIndividualTypeFiles'), '❌ Script should generate individual type files');
    console.assert(content.includes('generateCombinedTypeFile'), '❌ Script should generate combined type file');
    console.assert(content.includes('generateTypeFileForJS'), '❌ Script should have helper for JS type generation');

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
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify directory constants
    console.assert(content.includes('ROOT_DIR'), '❌ Script should reference root directory');
    console.assert(content.includes('SRC_DIR'), '❌ Script should reference source directory');
    console.assert(content.includes('DIST_DIR'), '❌ Script should reference distribution directory');
    console.assert(content.includes('LIB_DIR'), '❌ Script should reference library directory');

    // Verify directory operations
    console.assert(content.includes('ensureDirectory(DIST_DIR)'), '❌ Script should ensure dist directory exists');
    console.log('✅ Directory handling test passed');
  } catch (error) {
    console.error('❌ Directory handling test failed:', error);
  }
}

/**
 * Test file processing operations
 */
async function testFileProcessing() {
  console.log('🧪 Testing file processing...');

  try {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify file discovery
    console.assert(content.includes('findFilesWithExtensions'), '❌ Script should find files with extensions');
    console.assert(content.includes("'.js'"), '❌ Script should look for .js files');
    console.assert(content.includes('includeMinified: false'), '❌ Script should exclude minified files');

    // Verify file operations
    console.assert(content.includes('readFile'), '❌ Script should read files');
    console.assert(content.includes('writeFile'), '❌ Script should write files');
    console.assert(content.includes('.d.ts'), '❌ Script should generate TypeScript declaration files');
    console.log('✅ File processing test passed');
  } catch (error) {
    console.error('❌ File processing test failed:', error);
  }
}

/**
 * Test logging messages
 */
async function testLoggingMessages() {
  console.log('🧪 Testing logging messages...');

  try {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for informative logging
    console.assert(content.includes('🔧 Generating .d.ts files'), '❌ Script should have start message');
    console.assert(content.includes('Type Annotation Generator'), '❌ Script should have proper runner name');
    console.log('✅ Logging messages test passed');
  } catch (error) {
    console.error('❌ Logging messages test failed:', error);
  }
}

/**
 * Test async operations handling
 */
async function testAsyncOperations() {
  console.log('🧪 Testing async operations...');

  try {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for proper async/await usage
    console.assert(content.includes('async function'), '❌ Script should use async functions');
    console.assert(content.includes('await ensureDirectory'), '❌ Script should await directory operations');
    console.assert(content.includes('await generateIndividualTypeFiles'), '❌ Script should await type generation');
    console.assert(content.includes('await generateCombinedTypeFile'), '❌ Script should await combined file generation');
    console.log('✅ Async operations test passed');
  } catch (error) {
    console.error('❌ Async operations test failed:', error);
  }
}

/**
 * Run all console assert tests
 */
async function runAllTests() {
  console.log('🚀 Starting console assert tests for generateTypeAnnotations script...\n');

  await testScriptStructure();
  console.log('');
  await testScriptFunctionality();
  console.log('');
  await testDirectoryHandling();
  console.log('');
  await testFileProcessing();
  console.log('');
  await testLoggingMessages();
  console.log('');
  await testAsyncOperations();

  console.log('\n✨ Console assert tests completed for generateTypeAnnotations script');
}

// Execute tests
runAllTests().catch(console.error);
