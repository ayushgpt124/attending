import { build } from 'esbuild';

build({
  entryPoints: ['server.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist/server.js',
  external: ['express', 'vite', 'jsonwebtoken', 'bcrypt'],
}).catch(() => process.exit(1));
