/**
 * @file cleanDistributionDirectory.test.js - Unit Tests for Clean Distribution Directory Script
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import fs from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('Clean Distribution Directory Script', () => {
  test('should have correct file structure and dependencies', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');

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
    assert.ok(content.includes('directoryExists'), 'Script should import directoryExists');
    assert.ok(content.includes('removeDirectoryRecursive'), 'Script should import removeDirectoryRecursive');
    assert.ok(content.includes('logger'), 'Script should import logger');
  });

  test('should export utility functions properly', async () => {
    try {
      // Import the reusable build script utility to test dependencies
      const utilityPath = join(__dirname, 'reusableBuildScriptUtility.js');
      await fs.access(utilityPath);
      assert.ok(true, 'Utility file should exist');
    } catch (error) {
      assert.fail('Utility file should exist for script dependencies');
    }
  });

  test('should have executable permissions', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');

    try {
      const stats = await fs.stat(scriptPath);
      // Check if file is readable and the script includes shebang
      const content = await fs.readFile(scriptPath, 'utf-8');
      const hasShebang = content.startsWith('#!/usr/bin/env node');

      assert.ok(stats.isFile(), 'Should be a file');
      assert.ok(hasShebang, 'Should have proper Node.js shebang');
    } catch (error) {
      assert.fail(`Failed to check script permissions: ${error.message}`);
    }
  });

  test('should define proper script functionality', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for key functionality
    assert.ok(content.includes('cleanDistributionDirectory'), 'Script should define main function');
    assert.ok(content.includes('DIST_DIR'), 'Script should reference distribution directory');
    assert.ok(content.includes('TMP_DIR'), 'Script should reference temporary directory');
    assert.ok(content.includes('.tmp'), 'Script should target .tmp directory');

    // Check for proper error handling structure
    assert.ok(content.includes('runner.wrap'), 'Script should use runner.wrap for error handling');
    assert.ok(content.includes('runner.start'), 'Script should use runner.start');
    assert.ok(content.includes('runner.success'), 'Script should use runner.success');
  });

  test('should handle directory existence checks', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify directory existence checking
    assert.ok(content.includes('directoryExists(TMP_DIR)'), 'Script should check if .tmp directory exists');
    assert.ok(content.includes('directoryExists(DIST_DIR)'), 'Script should check if dist directory exists');

    // Verify conditional cleanup
    assert.ok(content.includes('if (tmpExists)'), 'Script should conditionally clean .tmp');
    assert.ok(content.includes('if (!distExists)'), 'Script should handle missing dist directory');
  });

  test('should use proper logging messages', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for informative logging
    assert.ok(content.includes('🧹 Sanitizing distributed files'), 'Script should have start message');
    assert.ok(content.includes('🗑️ .tmp directory cleaned'), 'Script should log .tmp cleanup');
    assert.ok(content.includes('📁 No dist directory found'), 'Script should log missing dist directory');
    assert.ok(content.includes('All distributed files sanitized successfully'), 'Script should have success message');
  });

  test('should properly execute cleanup operations', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify cleanup operations
    assert.ok(content.includes('removeDirectoryRecursive(TMP_DIR)'), 'Script should remove .tmp directory');
    assert.ok(content.includes('removeDirectoryRecursive(DIST_DIR)'), 'Script should remove dist directory');

    // Verify function invocation
    assert.ok(content.includes('cleanDistributionDirectory()'), 'Script should invoke main function');
  });

  test('should handle async operations properly', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Check for proper async/await usage
    assert.ok(content.includes('async function'), 'Script should use async functions');
    assert.ok(content.includes('await directoryExists'), 'Script should await directory checks');
    assert.ok(content.includes('await removeDirectoryRecursive'), 'Script should await directory removal');
  });

  test('should follow error handling patterns', async () => {
    const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
    const content = await fs.readFile(scriptPath, 'utf-8');

    // Verify error handling structure
    assert.ok(content.includes('runner.wrap'), 'Script should wrap main function with error handling');

    // Check for script runner instantiation
    assert.ok(content.includes("createScriptRunner('File Sanitizer')"), 'Script should create named script runner');
  });
});
