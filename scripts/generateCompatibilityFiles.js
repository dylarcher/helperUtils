#!/usr/bin/env node
import { tmpdir } from 'os';
import { join } from 'path';
import {
  convertToFetchBased,
  createScriptRunner,
  createStandaloneBundle,
  ensureDirectory,
  findJSFiles,
  getScriptPaths,
  logger,
  pathJoin,
  pathRelative,
  readFile,
  runCommand,
  unlink,
  writeFile
} from './reusableBuildScriptUtility.js';

const { ROOT_DIR, SRC_DIR, DIST_DIR, LIB_DIR } = getScriptPaths();
const runner = createScriptRunner('Compatibility Files Generator');

const generateCompatibilityFiles = runner.wrap(async function() {
  runner.start('🔧 Generating compatibility files and distributing to dist/GenX...');

  await ensureDirectory(DIST_DIR);
  await ensureDirectory(LIB_DIR);

  // 1. Bundle src/** files by directory to dist/GenX
  await bundleDirectoryFiles();

  // 2. Generate special variants of src/index.js
  const indexPath = pathJoin(SRC_DIR, 'index.js');
  await generateIndexVariants(indexPath);

  runner.success();
});

async function bundleDirectoryFiles() {
  const jsFiles = await findJSFiles(SRC_DIR);
  const nonIndexFiles = jsFiles.filter(file => !file.includes('index.js'));

  // Group files by their parent directory
  const filesByDirectory = {};

  for (const filePath of nonIndexFiles) {
    const relativePath = pathRelative(SRC_DIR, filePath);
    const pathParts = relativePath.split('/');

    if (pathParts.length > 1) {
      // File is in a subdirectory
      const dirName = pathParts[0];
      if (!filesByDirectory[dirName]) {
        filesByDirectory[dirName] = [];
      }
      filesByDirectory[dirName].push(filePath);
    } else {
      // File is in root src directory
      const fileName = pathParts[0].replace('.js', '');
      if (!filesByDirectory[fileName]) {
        filesByDirectory[fileName] = [];
      }
      filesByDirectory[fileName].push(filePath);
    }
  }

  // Bundle files for each directory
  for (const [dirName, files] of Object.entries(filesByDirectory)) {
    await bundleDirectoryToFile(dirName, files);
  }
}

async function bundleDirectoryToFile(dirName, filePaths) {
  const outputPath = pathJoin(LIB_DIR, `${dirName}.js`);

  let bundledContent = `// Bundled ${dirName} modules\n\n`;

  for (const filePath of filePaths) {
    let content = await readFile(filePath, 'utf-8');
    const fileName = pathRelative(SRC_DIR, filePath);

    // Process and clean the content
    content = cleanFileContent(content);

    bundledContent += `// === ${fileName} ===\n`;
    bundledContent += content;
    bundledContent += '\n\n';
  }

  await writeFile(outputPath, bundledContent);
  logger.generated(pathRelative(ROOT_DIR, outputPath));
}

function cleanFileContent(content) {
  // Remove import statements
  content = content.replace(/import\s+(?:\*\s+as\s+(\w+)|{([^}]+)}|\*|(\w+))\s+from\s+['"`]([^'"`]+)['"`];?\s*\n?/g, '');

  // Remove export default statements but keep the declaration
  content = content.replace(/export\s+default\s+/g, '');

  // Remove export keyword from declarations but keep the declarations
  content = content.replace(/export\s+(const|let|var|function|class)\s+/g, '$1 ');

  // Remove named export statements
  content = content.replace(/export\s+{[^}]*}(\s+from\s+['"`][^'"`]+['"`])?\s*;?\s*\n?/g, '');

  // Remove export * statements
  content = content.replace(/export\s+\*\s+(as\s+\w+\s+)?from\s+['"`][^'"`]+['"`]\s*;?\s*\n?/g, '');

  // Remove any remaining standalone 'from' statements
  content = content.replace(/^\s*from\s+['"`][^'"`]+['"`]\s*;?\s*$/gm, '');

  // Clean up extra whitespace
  content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

  return content.trim();
}

async function generateIndexVariants(indexPath) {
  const content = await readFile(indexPath, 'utf-8');

  // Generate different variants of the main index file
  const variants = [
    { ext: '.cjs', type: 'commonjs' },
    { ext: '.mjs', type: 'es6' },
    { ext: '.js', type: 'fetch' },
    { ext: '.amd.js', type: 'amd' },
    { ext: '.umd.js', type: 'umd' },
    { ext: '.system.js', type: 'system' }
  ];

  for (const variant of variants) {
    const outputPath = pathJoin(DIST_DIR, `GenX${variant.ext}`);
    await generateVariant(content, outputPath, variant.type);
  }
}

async function generateVariant(content, outputPath, variantType) {
  let tempConfigFile = null;

  try {
    if (variantType === 'fetch') {
      // Special fetch-based variant
      const fetchContent = convertToFetchBased(content);
      await writeFile(outputPath, fetchContent);
    } else if (['amd', 'umd', 'system'].includes(variantType)) {
      // Standalone embedded variants
      const standaloneContent = createStandaloneBundle(content, 'GenX', variantType);
      await writeFile(outputPath, standaloneContent);
    } else {
      // Use SWC for CJS and MJS transformations
      const swcConfig = {
        jsc: {
          target: 'es2020',
          parser: {
            syntax: 'ecmascript'
          }
        },
        module: {
          type: variantType,
          strict: true
        },
        sourceMaps: false
      };

      tempConfigFile = join(tmpdir(), `swc-config-${Date.now()}.json`);
      await writeFile(tempConfigFile, JSON.stringify(swcConfig));

      const tempInputFile = join(tmpdir(), `input-${Date.now()}.js`);
      await writeFile(tempInputFile, content);

      const swcArgs = ['swc', tempInputFile, '-o', outputPath, '--config-file', tempConfigFile];
      try {
        await runCommand('npx', swcArgs, `SWC transformation for ${variantType}`, { stdio: 'pipe' }, process.env);
      } catch (error) {
        logger.warning(`SWC transformation failed for ${outputPath}: ${error.message}`);
        // Fallback: just copy the content with basic transformations
        let fallbackContent = content;
        if (variantType === 'commonjs') {
          fallbackContent = content
            .replace(/import\s+(?:\*\s+as\s+(\w+)|{([^}]+)}|\*|(\w+))\s+from\s+['"`]([^'"`]+)['"`];?/g,
              (match, starAs, destructured, defaultImport, path) => {
                if (starAs) return `const ${starAs} = require('${path}');`;
                if (destructured) return `const {${destructured}} = require('${path}');`;
                if (defaultImport) return `const ${defaultImport} = require('${path}');`;
                return `require('${path}');`;
              })
            .replace(/export\s+(?:const|let|var|function|class)\s+([^=\s;({]+)/g, (match, name) => {
              return match.replace('export ', '') + `\nmodule.exports.${name.trim()} = ${name.trim()};`;
            })
            .replace(/export\s+default\s+([^;]+);?/g, 'module.exports.default = $1;')
            .replace(/export\s+{([^}]+)}/g, (match, names) => {
              return names.split(',').map(name => `module.exports.${name.trim()} = ${name.trim()};`).join('\n');
            });
        }
        await writeFile(outputPath, fallbackContent);
      }

      // Clean up temp files
      try {
        await unlink(tempInputFile);
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    logger.generated(pathRelative(ROOT_DIR, outputPath));
  } catch (error) {
    logger.warning(`Error generating ${outputPath}: ${error.message}`);
  } finally {
    if (tempConfigFile) {
      try {
        await unlink(tempConfigFile);
      } catch (e) {
        if (e.code !== 'ENOENT') {
          logger.warning(`Failed to remove temporary SWC config file ${tempConfigFile}: ${e.message}`);
        }
      }
    }
  }
}

generateCompatibilityFiles();
