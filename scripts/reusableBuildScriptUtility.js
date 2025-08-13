#!/usr/bin/env node
import { spawn } from 'child_process';
import { mkdir, readdir, readFile, stat, writeFile } from 'fs/promises';
import { dirname, extname, join, relative } from 'path';
import { fileURLToPath } from 'url';
export function getScriptPaths() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const ROOT_DIR = dirname(__dirname);
  const SRC_DIR = join(ROOT_DIR, 'src');
  const DIST_DIR = join(ROOT_DIR, 'dist');
  const LIB_DIR = join(DIST_DIR, 'GenX');
  const TYPES_DIR = join(DIST_DIR, 'types');
  return {
    __dirname,
    ROOT_DIR,
    SRC_DIR,
    DIST_DIR,
    LIB_DIR,
    TYPES_DIR
  };
}
export const logger = {
  info: (message) => console.info(message),
  error: (message) => console.error(message),
  success: (message) => console.info(`✅ ${message}`),
  warning: (message) => console.warn(`⚠️  ${message}`),
  working: (message) => console.info(`🔄 ${message}...`),
  completed: (message) => console.info(`  ✅ ${message} completed`),
  generated: (relativePath) => console.info(`  📝 Generated: ${relativePath}`),
  optimized: (relativePath) => console.info(`  ⚡ Optimized: ${relativePath}`),
  removed: (relativePath) => console.info(`  🗑️  Removed: ${relativePath}`),
  dirRemoved: (relativePath) => console.info(`  📂 Removed directory: ${relativePath}`)
};
export async function ensureDirectory(dirPath) {
  await mkdir(dirPath, { recursive: true });
}
export async function directoryExists(path) {
  try {
    const stats = await stat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
}
export async function fileExists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}
export async function findJSFiles(dir, options = {}) {
  const {
    includeTests = false,
    extensions = ['.js'],
    recursive = true
  } = options;
  const files = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory() && recursive) {
      files.push(...await findJSFiles(fullPath, options));
    } else if (entry.isFile()) {
      const ext = extname(entry.name);
      const isValidExtension = extensions.includes(ext);
      const isTestFile = entry.name.includes('.test.') ||
                        entry.name.includes('.spec.') ||
                        entry.name.includes('.e2e.');
      if (isValidExtension && (includeTests || !isTestFile)) {
        files.push(fullPath);
      }
    }
  }
  return files;
}
export async function findFilesWithExtensions(dir, extensions, options = {}) {
  const {
    includeMinified = false,
    recursive = true
  } = options;
  const files = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory() && recursive) {
      files.push(...await findFilesWithExtensions(fullPath, extensions, options));
    } else if (entry.isFile()) {
      const ext = extname(entry.name);
      const isValidExtension = extensions.includes(ext) ||
        extensions.some(e => entry.name.endsWith(e));
      const isMinified = entry.name.includes('.min.');
      if (isValidExtension && (includeMinified || !isMinified)) {
        files.push(fullPath);
      }
    }
  }
  return files;
}
export function runCommand(command, args, description, options = {}, currentEnv = process.env) {
  const {
    cwd = getScriptPaths().ROOT_DIR,
    stdio = 'inherit',
    envVars = {}
  } = options;
  return new Promise((resolve, reject) => {
    logger.working(description);
    logger.info(`Attempting to run command: ${command} ${args.join(' ')}`);
    const env = Object.assign({}, currentEnv, envVars);
    const process = spawn(command, args, {
      cwd,
      stdio,
      env
    });
    let stderr = '';
    if (stdio === 'pipe') {
      process.stderr?.on('data', (data) => {
        stderr += data.toString();
      });
    }
    process.on('close', (code) => {
      if (code === 0) {
        logger.completed(description);
        resolve({ code, stderr });
      } else {
        const errorMessage = `${description} failed with exit code ${code}${stderr ? ': ' + stderr : ''}`;
        logger.error(errorMessage);
        reject(new Error(errorMessage));
      }
    });
    process.on('error', (error) => {
      const errorMessage = `Failed to start ${description}: ${error.message}`;
      logger.error(errorMessage);
      reject(new Error(errorMessage));
    });
  });
}
export function handleScriptError(operation, error) {
  logger.error(`❌ Error ${operation}: ${error.message}`);
  process.exitCode = 1;
}
export function wrapAsyncScript(scriptName, asyncFunction) {
  return async function(...args) {
    try {
      await asyncFunction(...args);
    } catch (error) {
      handleScriptError(`running ${scriptName}`, error);
      throw error;
    }
  };
}
export async function processFiles(files, processingFunction, operation = 'processing files') {
  logger.info(`🔧 ${operation}...`);
  const results = [];
  for (const file of files) {
    try {
      const result = await processingFunction(file);
      results.push(result);
    } catch (error) {
      logger.warning(`Failed to process ${file}: ${error.message}`);
    }
  }
  return results;
}
export function transformExtension(filePath, oldExt, newExt) {
  return filePath.replace(new RegExp(`\\${oldExt}$`), newExt);
}
export function createOutputPath(inputPath, inputDir, outputDir, newExtension) {
  const relativePath = relative(inputDir, inputPath);
  return join(outputDir, newExtension ? transformExtension(relativePath, extname(relativePath), newExtension) : relativePath);
}
export function simpleMinify(content) {
  return content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/\s+/g, ' ')
    .replace(/;\s*}/g, '}')
    .replace(/{\s*/g, '{')
    .replace(/\s*}/g, '}')
    .replace(/,\s*/g, ',')
    .trim();
}
export function wrapInUMD(content, moduleName) {
  return `(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.${moduleName} = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
${content.split('\n').map(line => '  ' + line).join('\n')}
  return typeof module !== 'undefined' && module.exports ? module.exports : {};
}));`;
}
export function wrapInAMD(content) {
  return `define([], function() {
${content.split('\n').map(line => '  ' + line).join('\n')}
  return typeof module !== 'undefined' && module.exports ? module.exports : {};
});`;
}
export function wrapInSystem(content) {
  return `System.register([], function(exports, module) {
  return {
    execute: function() {
${content.split('\n').map(line => '      ' + line).join('\n')}
      if (typeof module !== 'undefined' && module.exports) {
        Object.keys(module.exports).forEach(key => {
          exports(key, module.exports[key]);
        });
      }
    }
  };
});`;
}

export function convertToFetchBased(content) {
  // For the fetch-based approach, we'll create a simpler solution
  // that defines modules on globalThis and uses dynamic import simulation
  let result = content;

  // Replace import statements with global variable access
  result = result.replace(/import\s+(?:\*\s+as\s+(\w+)|{([^}]+)}|\*|(\w+))\s+from\s+['"`]([^'"`]+)['"`];?/g,
    (match, starAs, destructured, defaultImport, path) => {
      const modulePath = path.replace(/^\.\//, '').replace(/\//, '_').replace('.js', '');
      if (starAs) {
        return `const ${starAs} = globalThis.GenX_${modulePath} || {};`;
      } else if (destructured) {
        return `const {${destructured}} = globalThis.GenX_${modulePath} || {};`;
      } else if (defaultImport) {
        return `const ${defaultImport} = globalThis.GenX_${modulePath} || {};`;
      }
      return `// Load ${path}`;
    }
  );

  // Replace export statements to define on globalThis
  result = result.replace(/export\s+(?:const|let|var|function|class)\s+([^=\s;({]+)/g, (match, name) => {
    return match.replace('export ', '') + `\n(globalThis.GenX = globalThis.GenX || {})[${JSON.stringify(name)}] = ${name};`;
  });

  result = result.replace(/export\s+{([^}]+)}/g, (match, names) => {
    const assignments = names.split(',').map(name => {
      const cleaned = name.trim();
      return `(globalThis.GenX = globalThis.GenX || {})[${JSON.stringify(cleaned)}] = ${cleaned};`;
    }).join('\n');
    return assignments;
  });

  result = result.replace(/export\s+\*\s+as\s+(\w+)\s+from\s+['"`]([^'"`]+)['"`];?/g, (match, name, path) => {
    const modulePath = path.replace(/^\.\//, '').replace(/\//, '_').replace('.js', '');
    return `(globalThis.GenX = globalThis.GenX || {})[${JSON.stringify(name)}] = globalThis.GenX_${modulePath} || {};`;
  });

  result = result.replace(/export\s+\*\s+from\s+['"`]([^'"`]+)['"`];?/g, (match, path) => {
    const modulePath = path.replace(/^\.\//, '').replace(/\//, '_').replace('.js', '');
    return `Object.assign(globalThis.GenX = globalThis.GenX || {}, globalThis.GenX_${modulePath} || {});`;
  });

  // Wrap in IIFE
  const lines = result.split('\n');
  const indentedLines = lines.map(line => '  ' + line);
  const joinedContent = indentedLines.join('\n');

  return `(function() {
  'use strict';
  globalThis.GenX = globalThis.GenX || {};

${joinedContent}

  return globalThis.GenX;
})();`;
}

export function createStandaloneBundle(content, moduleName, format) {
  // Create a simplified standalone bundle by processing the content
  let bundleContent = content;
  const exportedItems = [];

  // Remove import statements and collect what would be imported
  bundleContent = bundleContent.replace(/import\s+(?:\*\s+as\s+(\w+)|{([^}]+)}|\*|(\w+))\s+from\s+['"`]([^'"`]+)['"`];?/g,
    (match, starAs, destructured, defaultImport, path) => {
      // For standalone bundles, we assume all dependencies are included
      return `// ${match} (bundled)`;
    }
  );

  // Process export statements
  bundleContent = bundleContent.replace(/export\s+(?:const|let|var|function|class)\s+([^=\s;({]+)/g, (match, name) => {
    exportedItems.push(name.trim());
    return match.replace('export ', '');
  });

  bundleContent = bundleContent.replace(/export\s+{([^}]+)}/g, (match, names) => {
    names.split(',').forEach(name => exportedItems.push(name.trim()));
    return '';
  });

  bundleContent = bundleContent.replace(/export\s+\*\s+as\s+(\w+)\s+from\s+['"`]([^'"`]+)['"`];?/g, (match, name, path) => {
    exportedItems.push(name);
    return `const ${name} = {}; // From ${path} (would be bundled)`;
  });

  bundleContent = bundleContent.replace(/export\s+\*\s+from\s+['"`]([^'"`]+)['"`];?/g, (match, path) => {
    return `// Re-export all from ${path} (would be bundled)`;
  });

  bundleContent = bundleContent.replace(/export\s+default\s+([^;]+);?/g, (match, defaultExp) => {
    exportedItems.push('default');
    return `const _default = ${defaultExp};`;
  });

  // Create the export object
  const exportItems = exportedItems.map(exp => {
    if (exp === 'default') {
      return 'default: _default';
    } else {
      return `${exp}: typeof ${exp} !== 'undefined' ? ${exp} : undefined`;
    }
  });
  const exportObj = exportedItems.length > 0
    ? `{\n    ${exportItems.join(',\n    ')}\n  }`
    : '{}';

  // Add bundled module content (simplified)
  const contentLines = bundleContent.split('\n');
  const indentedContent = contentLines.map(line => '  ' + line).join('\n');

  const moduleContent = `
  // Standalone ${format.toUpperCase()} bundle for ${moduleName}
${indentedContent}

  // Module exports
  const moduleExports = ${exportObj};
  `;

  if (format === 'amd') {
    const moduleLines = moduleContent.split('\n');
    const indentedModule = moduleLines.map(line => '  ' + line).join('\n');
    return `define([], function() {
${indentedModule}
  return moduleExports;
});`;
  } else if (format === 'umd') {
    const moduleLines = moduleContent.split('\n');
    const indentedModule = moduleLines.map(line => '  ' + line).join('\n');
    return `(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.${moduleName} = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
${indentedModule}
  return moduleExports;
}));`;
  } else if (format === 'system') {
    const moduleLines = moduleContent.split('\n');
    const indentedModule = moduleLines.map(line => '      ' + line).join('\n');
    return `System.register([], function(exports, module) {
  return {
    execute: function() {
${indentedModule}
      Object.keys(moduleExports).forEach(function(key) {
        exports(key, moduleExports[key]);
      });
    }
  };
});`;
  }

  return moduleContent;
}
export function createBasicSourceMap(distFile, sourceFile, fileName, sourceContent) {
  return {
    version: 3,
    file: fileName,
    sourceRoot: '',
    sources: [relative(dirname(distFile), sourceFile)],
    sourcesContent: [sourceContent],
    names: [],
    mappings: 'AAAA'
  };
}
export async function addSourceMapReference(distFile, sourceMapPath) {
  const distContent = await readFile(distFile, 'utf-8');
  const sourceMapComment = `\n//# sourceMappingURL=${relative(dirname(distFile), sourceMapPath)}`;
  if (!distContent.includes('sourceMappingURL')) {
    await writeFile(distFile, distContent + sourceMapComment);
  }
}
export async function removeDirectoryRecursive(dir) {
  const { rmdir, unlink } = await import('fs/promises');
  const { ROOT_DIR } = getScriptPaths();
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const promises = entries.map(async (entry) => {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        await removeDirectoryRecursive(fullPath);
      } else {
        await unlink(fullPath);
        logger.removed(fullPath.replace(ROOT_DIR, ''));
      }
    });
    await Promise.all(promises);
    await rmdir(dir);
    logger.dirRemoved(dir.replace(ROOT_DIR, ''));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}
export function createScriptRunner(scriptName) {
  return {
    start: (message) => logger.info(`${message || `🔧 Running ${scriptName}...`}`),
    success: (message) => logger.success(message || `${scriptName} completed successfully!`),
    error: (error) => handleScriptError(scriptName, error),
    wrap: (asyncFunction) => wrapAsyncScript(scriptName, asyncFunction)
  };
}
export { mkdir, readdir, readFile, stat, unlink, writeFile } from 'fs/promises';
export {
  basename, dirname as pathDirname,
  extname as pathExtname,
  join as pathJoin,
  relative as pathRelative
} from 'path';

