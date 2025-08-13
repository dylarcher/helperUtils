# GenX Build Scripts Documentation

This directory contains the build automation and development scripts for GenX. Each script is designed to handle specific aspects of the build, test, and deployment pipeline.

## Build System Overview

The GenX build system generates multiple module formats and supports comprehensive testing, documentation generation, and optimization.

### Generated Formats

1. **Type Declarations** (`.d.ts`) - TypeScript definition files
2. **CommonJS** (`.cjs`) - Node.js compatible modules
3. **ES Modules** (`.mjs`) - Modern JavaScript modules
4. **UMD** (`.umd.js`) - Universal Module Definition for browsers and Node.js
5. **Minified versions** (`.min.*`) - Optimized versions of each format
6. **Source maps** (`.*.map`) - For debugging support

## Script Overview

| Script | Purpose | Usage |
|--------|---------|--------|
| [`cleanDistributionDirectory.js`](./cleanDistributionDirectory.js) | Cleans build artifacts and temporary files | `npm run build:cleanse` |
| [`generateTypeAnnotations.js`](./generateTypeAnnotations.js) | Generates TypeScript declaration files | `npm run build:types` |
| [`generateCompatibilityFiles.js`](./generateCompatibilityFiles.js) | Creates compatibility builds for different environments | `npm run build:compat` |
| [`optimizeLibrarySourceFiles.js`](./optimizeLibrarySourceFiles.js) | Optimizes and minifies source files | `npm run build:library` |
| [`generateSourceMapFiles.js`](./generateSourceMapFiles.js) | Generates source maps for debugging | `npm run build:maps` |
| [`generateCoverageReport.js`](./generateCoverageReport.js) | Generates test coverage reports | `npm run test:results` |
| [`unitTestSuitesThresholds.js`](./unitTestSuitesThresholds.js) | Runs unit tests with coverage thresholds | `npm test` |
| [`automatedE2EUserFlows.js`](./automatedE2EUserFlows.js) | Executes end-to-end test suites | `npm run test:e2e` |
| [`reusableBuildScriptUtility.js`](./reusableBuildScriptUtility.js) | Common utilities for build scripts | (imported by other scripts) |

## Build Process Flow

The build process follows this sequence:

1. **Pre-build** (`npm run prebuild`)
   - Runs `build:cleanse` to clean directories
   - Runs `test:results` to ensure all tests pass

2. **Build** (`npm run build`)
   - Runs `build:types` to generate TypeScript definitions
   - Runs `build:compat` to create compatibility files

3. **Post-build** (`npm run postbuild`)
   - Runs `build:library` to optimize source files
   - Runs `build:maps` to generate source maps

## Script Testing

Each build script has comprehensive tests:

- **Unit Tests** (`.test.js`) - Node.js test runner with assertions
- **Console Tests** (`.spec.js`) - Browser-compatible console.assert tests
- **E2E Tests** (`.e2e.js`) - End-to-end integration tests with Playwright

Run build script tests:

```bash
npm run test:build    # Run all build script unit tests
npm run test:log      # Run console assertion tests
```

## Primary Build Commands

```bash
# Build all formats for all JavaScript files
npm run build

# Clean all generated files
npm run build:cleanse

# Individual build steps
npm run build:types      # Generate TypeScript definitions
npm run build:compat     # Generate compatibility files
npm run build:library    # Optimize and minify source files
npm run build:maps       # Generate source maps
```

## Error Handling

All build scripts use the `reusableBuildScriptUtility.js` module which provides:

- Consistent error handling and logging
- Progress reporting and timing
- File system operations with proper error handling
- Path resolution and directory management

## File Structure

For each source file like `src/core/cache.js`, the build system generates:

```text
src/core/
├── cache.js                    # Original source
├── cache.d.ts                  # TypeScript declarations
├── cache.d.ts.map              # Source map for declarations
├── cache.min.d.ts              # Minified declarations
├── cache.min.d.ts.map          # Source map for minified declarations
├── cache.cjs                   # CommonJS module
├── cache.cjs.map               # Source map
├── cache.min.cjs               # Minified CommonJS
├── cache.min.cjs.map           # Source map for minified
├── cache.mjs                   # ES Module
├── cache.mjs.map               # Source map
├── cache.min.mjs               # Minified ES Module
├── cache.min.mjs.map           # Source map for minified
├── cache.umd.js                # UMD module
├── cache.umd.js.map            # Source map
├── cache.min.umd.js            # Minified UMD
├── cache.min.umd.js.map        # Source map for minified
├── cache.amd.js                # AMD module
├── cache.amd.js.map            # Source map
├── cache.min.amd.js            # Minified AMD
├── cache.min.amd.js.map        # Source map for minified
├── cache.system.js             # SystemJS module
├── cache.system.js.map         # Source map
├── cache.min.system.js         # Minified SystemJS
└── cache.min.system.js.map     # Source map for minified
```

## Tools Used

- **SWC** - For JavaScript transpilation and minification
- **TypeScript Compiler** - For generating type declarations
- **Custom Node.js Scripts** - For orchestrating the build process

## Configuration Files

- **`.swcrc`** - SWC configuration for module transpilation
- **`tsconfig.build.json`** - TypeScript configuration for declaration generation
- **`scripts/build-all-formats.js`** - Main build orchestration script
- **`scripts/clean-generated.js`** - Cleanup script

## Usage Examples

### Using Generated Modules

```javascript
// CommonJS (Node.js)
const { LRUCache } = require('./src/core/cache.cjs');

// ES Modules (Modern browsers/Node.js)
import { LRUCache } from './src/core/cache.mjs';

// UMD (Browser with script tag)
<script src="./src/core/cache.umd.js"></script>

// AMD (RequireJS)
define(['./src/core/cache.amd'], function(cache) {
  // use cache.LRUCache
});

// SystemJS
System.import('./src/core/cache.system.js').then(module => {
  // use module.LRUCache
});
```

### TypeScript Integration

```typescript
// Use generated type definitions
import { LRUCache } from './src/core/cache';
// TypeScript will automatically find cache.d.ts
```

## Build Process Details

1. **File Discovery**: Recursively finds all `.js` files in `src/`, excluding test files
2. **Type Generation**: Attempts to generate TypeScript declarations using `tsc --allowJs`
3. **Module Transpilation**: Uses SWC to generate each module format
4. **Minification**: Creates minified versions using SWC's minify option
5. **Source Maps**: Generates source maps for debugging
6. **Asset Processing**: Creates source maps for CSS, SVG, and other assets

## Handling Errors

- If TypeScript declaration generation fails, the system creates basic fallback `.d.ts` files
- Build continues even if individual files fail to process
- Detailed error messages are logged for debugging

## Performance

- Parallel processing where possible
- Efficient file filtering to exclude test files
- Incremental builds (only processes changed files when run individually)
- Optimized minification settings

## Maintenance

### Adding New Formats

To add support for additional module formats, edit `scripts/build-all-formats.js` and add to the `formats` array:

```javascript
const formats = [
  // existing formats...
  { ext: 'new.js', config: { module: { type: 'new-format' } }, tool: 'swc' }
];
```

### Cleaning Issues

If build artifacts become corrupted:

```bash
npm run clean  # Remove all generated files
npm run build  # Rebuild everything fresh
```

### Debugging Build Issues

1. Check individual file processing: `node scripts/build-all-formats.js`
2. Verify SWC configuration: `.swcrc`
3. Check TypeScript configuration: `tsconfig.build.json`
4. Review build logs for specific error messages

## Integration with CI/CD

The build system is designed to work in CI/CD pipelines:

- All dependencies are included in `package.json`
- Build artifacts are generated in-place alongside source files
- Exit codes properly indicate build success/failure
- Comprehensive logging for debugging

## Future Enhancements

Potential improvements for the build system:

1. **Incremental Builds** - Only rebuild changed files
2. **Bundle Analysis** - Generate bundle size reports
3. **Tree Shaking** - Remove unused code in production builds
4. **Custom Module Formats** - Support for additional module systems
5. **Build Caching** - Cache intermediate build artifacts
