import commonjs from '@rollup/plugin-commonjs';
import resolve from '@rollup/plugin-node-resolve';
import swc from '@rollup/plugin-swc';
import terser from '@rollup/plugin-terser';
import { defineConfig } from 'rollup';
import del from 'rollup-plugin-delete';

export default defineConfig({
  input: 'src/index.js',
  output: [
    {
      file: 'dts/GenX.cjs',
      format: 'cjs',
      sourcemap: true,
    },
    {
      file: 'dts/GenX.mjs',
      format: 'es',
      sourcemap: true,
    },
    {
      file: 'dts/GenX.js',
      format: 'iife',
      name: 'GenX',
      sourcemap: true,
    },
    {
      file: 'dts/GenX.umd.js',
      format: 'umd',
      name: 'GenX',
      sourcemap: true,
    },
    {
      file: 'dts/GenX.system.js',
      format: 'system',
      sourcemap: true,
    },
  ],
  plugins: [
    del({ targets: 'dts/*' }),
    resolve(),
    commonjs(),
    swc({
      jsc: {
        parser: {
          syntax: 'ecmascript',
          decorators: false,
        },
        target: 'es2020',
        loose: false,
        externalHelpers: true,
      },
    }),
    terser(),
  ],
});
