#!/usr/bin/env node
import archiver from 'archiver';
import { createWriteStream } from 'fs';
import { readdir, stat } from 'fs/promises';
import * as tar from 'tar';
import {
  createScriptRunner,
  directoryExists,
  ensureDirectory,
  getScriptPaths,
  logger,
  pathJoin,
  runCommand
} from './reusableBuildScriptUtility.js';

const { ROOT_DIR, DIST_DIR } = getScriptPaths();
const PKGS_DIR = pathJoin(ROOT_DIR, 'dist/pkgs');
const runner = createScriptRunner('Package Compressor');

const generateCompressedPackages = runner.wrap(async function() {
  runner.start('📦 Generating compressed packages of distribution files...');

  // Check if dist directory exists and has content
  if (!(await directoryExists(DIST_DIR))) {
    throw new Error('dist directory not found. Run `npm run build` first.');
  }

  const distFiles = await readdir(DIST_DIR);
  if (distFiles.length === 0) {
    throw new Error('dist directory is empty. Run `npm run build` first.');
  }

  // Ensure pkgs directory exists
  await ensureDirectory(PKGS_DIR);

  // Clean existing packages
  await cleanExistingPackages();

  // Generate version info
  const packageInfo = await getPackageInfo();
  const baseFileName = `GenX-v${packageInfo.version}`;

  // Generate required formats
  await generateZipPackage(baseFileName);
  await generateTarGzPackage(baseFileName);

  // Generate optional formats (if tools are available)
  await generateOptionalPackages(baseFileName);

  // Generate package manifest
  await generatePackageManifest(packageInfo);

  runner.success();
});

async function cleanExistingPackages() {
  logger.working('Cleaning existing packages');

  try {
    const existingFiles = await readdir(PKGS_DIR);
    const packageFiles = existingFiles.filter(file =>
      file.startsWith('GenX') && (
        file.endsWith('.zip') ||
        file.endsWith('.tar.gz') ||
        file.endsWith('.7z') ||
        file.endsWith('.rar')
      )
    );

    for (const file of packageFiles) {
      await runCommand(`rm "${pathJoin(PKGS_DIR, file)}"`, 'Remove existing package');
      logger.removed(`pkgs/${file}`);
    }
  } catch (error) {
    // Directory might not exist yet, that's okay
    logger.info('No existing packages to clean');
  }
}

async function getPackageInfo() {
  const packageJsonPath = pathJoin(ROOT_DIR, 'package.json');
  const { readFile } = await import('fs/promises');
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf-8'));

  return {
    name: packageJson.name,
    version: packageJson.version,
    description: packageJson.description
  };
}

async function generateZipPackage(baseFileName) {
  logger.working('Creating ZIP package');

  const zipPath = pathJoin(PKGS_DIR, `${baseFileName}.zip`);
  const output = createWriteStream(zipPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  return new Promise((resolve, reject) => {
    output.on('close', () => {
      logger.generated(`pkgs/${baseFileName}.zip (${(archive.pointer() / 1024 / 1024).toFixed(2)} MB)`);
      resolve();
    });

    archive.on('error', reject);
    archive.pipe(output);

    // Add the entire dist directory to the archive
    archive.directory(DIST_DIR, 'dist');
    archive.finalize();
  });
}

async function generateTarGzPackage(baseFileName) {
  logger.working('Creating TAR.GZ package');

  const tarGzPath = pathJoin(PKGS_DIR, `${baseFileName}.tar.gz`);

  await tar.create(
    {
      gzip: true,
      file: tarGzPath,
      cwd: ROOT_DIR
    },
    ['dist']
  );

  const stats = await stat(tarGzPath);
  logger.generated(`pkgs/${baseFileName}.tar.gz (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
}

async function generateOptionalPackages(baseFileName) {
  // Try to generate 7z package
  try {
    await runCommand('which 7z', 'Check 7z availability');
    logger.working('Creating 7Z package');

    const cmd7z = `7z a "${pathJoin(PKGS_DIR, baseFileName)}.7z" "${DIST_DIR}"/*`;
    await runCommand(cmd7z, 'Create 7Z package');

    const stats = await stat(pathJoin(PKGS_DIR, `${baseFileName}.7z`));
    logger.generated(`pkgs/${baseFileName}.7z (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  } catch (error) {
    logger.warning('7z not available, skipping 7Z package generation');
  }

  // Try to generate RAR package
  try {
    await runCommand('which rar', 'Check rar availability');
    logger.working('Creating RAR package');

    const cmdRar = `rar a -m5 "${pathJoin(PKGS_DIR, baseFileName)}.rar" "${DIST_DIR}"/*`;
    await runCommand(cmdRar, 'Create RAR package');

    const stats = await stat(pathJoin(PKGS_DIR, `${baseFileName}.rar`));
    logger.generated(`pkgs/${baseFileName}.rar (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  } catch (error) {
    logger.warning('rar not available, skipping RAR package generation');
  }
}

async function generatePackageManifest(packageInfo) {
  logger.working('Generating package manifest');

  const manifestPath = pathJoin(PKGS_DIR, 'packages.json');
  const files = await readdir(PKGS_DIR);
  const packages = [];

  for (const file of files) {
    if (file.startsWith('GenX') && file !== 'packages.json') {
      const filePath = pathJoin(PKGS_DIR, file);
      const stats = await stat(filePath);
      const extension = file.split('.').pop();
      const format = file.includes('.tar.gz') ? 'tar.gz' : extension;

      packages.push({
        filename: file,
        format: format.toUpperCase(),
        size: stats.size,
        sizeFormatted: `${(stats.size / 1024 / 1024).toFixed(2)} MB`,
        created: stats.ctime.toISOString()
      });
    }
  }

  const manifest = {
    name: packageInfo.name,
    version: packageInfo.version,
    description: packageInfo.description,
    generated: new Date().toISOString(),
    packages: packages.sort((a, b) => a.format.localeCompare(b.format))
  };

  const { writeFile } = await import('fs/promises');
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  logger.generated('pkgs/packages.json');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  generateCompressedPackages().catch(error => {
    console.error('❌ Error:', error.message);
    process.exit(1);
  });
}

export { generateCompressedPackages };
