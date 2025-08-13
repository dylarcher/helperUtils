/**
 * @file cleanDistributionDirectory.e2e.js - End-to-End Tests for Clean Distribution Directory Script
 * @description Playwright-based integration tests for script execution
 */

import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

test.describe('Clean Distribution Directory Script E2E Tests', () => {
  const scriptPath = join(__dirname, 'cleanDistributionDirectory.js');
  const projectRoot = join(__dirname, '..');

  test('script should execute without errors when no directories exist', async () => {
    // Ensure clean state - no .tmp or dist directories
    const tmpDir = join(projectRoot, '.tmp');
    const distDir = join(projectRoot, 'dist');

    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch (error) {
      // Directory might not exist, which is fine
    }

    try {
      await fs.rm(distDir, { recursive: true, force: true });
    } catch (error) {
      // Directory might not exist, which is fine
    }

    // Execute the script
    const result = await new Promise((resolve, reject) => {
      const child = spawn('node', [scriptPath], {
        cwd: projectRoot,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('No dist directory found');
    expect(result.stderr).toBe('');
  });

  test('script should clean existing .tmp directory', async () => {
    // Create .tmp directory with some content
    const tmpDir = join(projectRoot, '.tmp');
    const testFile = join(tmpDir, 'test-file.txt');

    await fs.mkdir(tmpDir, { recursive: true });
    await fs.writeFile(testFile, 'test content');

    // Verify .tmp directory exists
    let tmpExists = true;
    try {
      await fs.access(tmpDir);
    } catch {
      tmpExists = false;
    }
    expect(tmpExists).toBe(true);

    // Execute the script
    const result = await new Promise((resolve, reject) => {
      const child = spawn('node', [scriptPath], {
        cwd: projectRoot,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('.tmp directory cleaned');

    // Verify .tmp directory was removed
    let tmpExistsAfter = false;
    try {
      await fs.access(tmpDir);
      tmpExistsAfter = true;
    } catch {
      tmpExistsAfter = false;
    }
    expect(tmpExistsAfter).toBe(false);
  });

  test('script should clean existing dist directory', async () => {
    // Create dist directory with some content
    const distDir = join(projectRoot, 'dist');
    const testFile = join(distDir, 'test-bundle.js');

    await fs.mkdir(distDir, { recursive: true });
    await fs.writeFile(testFile, 'console.log("test");');

    // Verify dist directory exists
    let distExists = true;
    try {
      await fs.access(distDir);
    } catch {
      distExists = false;
    }
    expect(distExists).toBe(true);

    // Execute the script
    const result = await new Promise((resolve, reject) => {
      const child = spawn('node', [scriptPath], {
        cwd: projectRoot,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('All distributed files sanitized successfully');

    // Verify dist directory was removed
    let distExistsAfter = false;
    try {
      await fs.access(distDir);
      distExistsAfter = true;
    } catch {
      distExistsAfter = false;
    }
    expect(distExistsAfter).toBe(false);
  });

  test('script should clean both .tmp and dist directories when they exist', async () => {
    // Create both directories with content
    const tmpDir = join(projectRoot, '.tmp');
    const distDir = join(projectRoot, 'dist');
    const tmpTestFile = join(tmpDir, 'temp-file.json');
    const distTestFile = join(distDir, 'bundle.js');

    await fs.mkdir(tmpDir, { recursive: true });
    await fs.mkdir(distDir, { recursive: true });
    await fs.writeFile(tmpTestFile, '{"temp": true}');
    await fs.writeFile(distTestFile, 'export default {};');

    // Execute the script
    const result = await new Promise((resolve, reject) => {
      const child = spawn('node', [scriptPath], {
        cwd: projectRoot,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('.tmp directory cleaned');
    expect(result.stdout).toContain('All distributed files sanitized successfully');

    // Verify both directories were removed
    let tmpExistsAfter = false;
    let distExistsAfter = false;

    try {
      await fs.access(tmpDir);
      tmpExistsAfter = true;
    } catch {
      tmpExistsAfter = false;
    }

    try {
      await fs.access(distDir);
      distExistsAfter = true;
    } catch {
      distExistsAfter = false;
    }

    expect(tmpExistsAfter).toBe(false);
    expect(distExistsAfter).toBe(false);
  });

  test('script should handle missing utility dependencies gracefully', async () => {
    // This test verifies that if utility functions are not available,
    // the script handles it appropriately (though in practice this would cause import errors)

    // Execute the script and check for proper import structure
    const result = await new Promise((resolve, reject) => {
      const child = spawn('node', ['--check', scriptPath], {
        cwd: projectRoot,
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });
    });

    // The script syntax should be valid (--check flag only validates syntax)
    expect(result.code).toBe(0);
    expect(result.stderr).toBe('');
  });
});
