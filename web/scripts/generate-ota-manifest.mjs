import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const distDir = path.join(webRoot, 'dist');
const storageFile = path.join(webRoot, 'src', 'utils', 'storage.ts');

const storageSrc = fs.readFileSync(storageFile, 'utf8');
const versionMatch = storageSrc.match(/export const APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
const buildMatch = storageSrc.match(/export const APP_BUILD\s*=\s*(\d+)/);

const version = versionMatch ? versionMatch[1] : '1.4.0';
const build = buildMatch ? Number(buildMatch[1]) : 9;

function walk(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, rel));
    } else if (entry.isFile() && rel !== 'ota-manifest.json' && rel !== 'sw.js' && rel !== 'akce.json') {
      out.push(rel);
    }
  }
  return out;
}

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found, run vite build first');
  process.exit(1);
}

const files = walk(distDir).sort();
const manifest = {
  app: 'MnamPlan',
  version,
  build,
  generatedAt: new Date().toISOString(),
  files,
};

fs.writeFileSync(
  path.join(distDir, 'ota-manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n',
  'utf8'
);

console.log(`Generated ota-manifest.json: v${version} (build ${build}), ${files.length} files.`);
