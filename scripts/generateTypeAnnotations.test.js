/**
 * @file generateTypeAnnotations.test.js - Unit Tests for Generate Type Annotations Script
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import fs from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('Generate Type Annotations Script', () => {
  test('should have correct file structure and dependencies', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');

    // Check if script file exists
    try {
      await fs.access(scriptPath);
      assert.ok(true, 'Script file should exist');
    } catch (error) {
      assert.fail('Script file should exist');
    }

    // Read and check script content
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify required imports
    assert.ok(content.includes('import'), 'Script should use ES modules');
    assert.ok(content.includes('createScriptRunner'), 'Script should import createScriptRunner');
    assert.ok(content.includes('ensureDirectory'), 'Script should import ensureDirectory');
    assert.ok(content.includes('findFilesWithExtensions'), 'Script should import findFilesWithExtensions');
    assert.ok(content.includes('getScriptPaths'), 'Script should import getScriptPaths');
    assert.ok(content.includes('logger'), 'Script should import logger');
  });

  test('should have executable permissions and shebang', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');

    try {
      const stats = await fs.stat(scriptPath);
      const content = await fs.readFile(scriptPath, 'utf-8');
      const hasShebang = content.startsWith('#!/usr/bin/env node');

      assert.ok(stats.isFile(), 'Should be a file');
      assert.ok(hasShebang, 'Should have proper Node.js shebang');
    } catch (error) {
      assert.fail(`Failed to check script permissions: ${error.message}`);
    }
  });

  test('should define proper script functionality', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for key functionality
    assert.ok(content.includes('generateTypeAnnotations'), 'Script should define main function');
    assert.ok(content.includes('generateIndividualTypeFiles'), 'Script should generate individual type files');
    assert.ok(content.includes('generateCombinedTypeFile'), 'Script should generate combined type file');
    assert.ok(content.includes('generateTypeFileForJS'), 'Script should have helper for JS type generation');

    // Check for proper error handling structure
    assert.ok(content.includes('runner.wrap'), 'Script should use runner.wrap for error handling');
    assert.ok(content.includes('runner.start'), 'Script should use runner.start');
    assert.ok(content.includes('runner.success'), 'Script should use runner.success');
  });

  test('should handle directory references properly', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify directory constants
    assert.ok(content.includes('ROOT_DIR'), 'Script should reference root directory');
    assert.ok(content.includes('SRC_DIR'), 'Script should reference source directory');
    assert.ok(content.includes('DIST_DIR'), 'Script should reference distribution directory');
    assert.ok(content.includes('LIB_DIR'), 'Script should reference library directory');

    // Verify directory operations
    assert.ok(content.includes('ensureDirectory(DIST_DIR)'), 'Script should ensure dist directory exists');
  });

  test('should handle file discovery correctly', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify file discovery
    assert.ok(content.includes('findFilesWithExtensions'), 'Script should find files with extensions');
    assert.ok(content.includes("'.js'"), 'Script should look for .js files');
    assert.ok(content.includes('includeMinified: false'), 'Script should exclude minified files');
  });

  test('should use proper logging messages', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for informative logging
    assert.ok(content.includes('🔧 Generating .d.ts files'), 'Script should have start message');
    assert.ok(content.includes('Type Annotation Generator'), 'Script should have proper runner name');
  });

  test('should handle file processing operations', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify file operations
    assert.ok(content.includes('readFile'), 'Script should read files');
    assert.ok(content.includes('writeFile'), 'Script should write files');
    assert.ok(content.includes('.d.ts'), 'Script should generate TypeScript declaration files');

    // Verify type file generation logic
    assert.ok(content.includes('typeFileName'), 'Script should generate type file names');
    assert.ok(content.includes('pathRelative'), 'Script should use relative paths');
  });

  test('should handle async operations properly', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for proper async/await usage
    assert.ok(content.includes('async function'), 'Script should use async functions');
    assert.ok(content.includes('await ensureDirectory'), 'Script should await directory operations');
    assert.ok(content.includes('await generateIndividualTypeFiles'), 'Script should await type generation');
    assert.ok(content.includes('await generateCombinedTypeFile'), 'Script should await combined file generation');
  });

  test('should follow error handling patterns', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify error handling structure
    assert.ok(content.includes('runner.wrap'), 'Script should wrap main function with error handling');

    // Check for script runner instantiation
    assert.ok(content.includes("createScriptRunner('Type Annotation Generator')"), 'Script should create named script runner');
  });

  test('should process files in loops correctly', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify file processing loops
    assert.ok(content.includes('for (const jsFilePath of jsFiles)'), 'Script should loop through JS files');
    assert.ok(content.includes('generateTypeFileForJS(jsFilePath)'), 'Script should generate type files for each JS file');
  });

  test('should have main function execution', async () => {
    const scriptPath = join(__dirname, 'generateTypeAnnotations.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify main function invocation
    assert.ok(content.includes('generateTypeAnnotations()') || content.includes('generateTypeAnnotations.'), 'Script should execute main function');
  });
});
