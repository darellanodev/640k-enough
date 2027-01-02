// Builds the itch.io upload: releases/640k-enough-<version>-itch.zip
// Usage: pnpm release:itch
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const configs = ['src/modes/classic/config.ts', 'src/shared/config.ts'];
const originals = new Map();
const run = (command) => execSync(command, { stdio: 'inherit' });

// Keep the process alive on Ctrl+C so the config files are restored.
process.on('SIGINT', () => { process.exitCode = 1; });

try {
  // Turn debug off only while releasing.
  let found = 0;
  for (const file of configs) {
    const text = readFileSync(file, 'utf8');
    const match = text.match(/^export const DEBUG_MODE = (true|false);/m);
    if (!match) continue;
    found++;
    if (match[1] === 'false') continue;
    originals.set(file, text);
    writeFileSync(file, text.replace(match[0], 'export const DEBUG_MODE = false;'));
  }
  if (found === 0) throw new Error('DEBUG_MODE not found: check the paths in this script.');

  run('pnpm test:run --testTimeout=20000'); // Extra margin for slow machines.
  run('pnpm build');
} finally {
  for (const [file, text] of originals) writeFileSync(file, text);
}

// Zip the CONTENTS of dist, so index.html is at the root.
function listFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

const parts = [];
const directory = [];
let offset = 0;
const files = listFiles('dist');

for (const path of files) {
  const entry = Buffer.from(relative('dist', path).split(sep).join('/'));
  const data = readFileSync(path);
  const packed = deflateRawSync(data, { level: 9 });

  // Shared fields: version, UTF-8 flag, deflate, date 1980-01-01, CRC and sizes.
  const info = Buffer.alloc(26);
  info.writeUInt16LE(20, 0);
  info.writeUInt16LE(0x0800, 2);
  info.writeUInt16LE(8, 4);
  info.writeUInt16LE(0x21, 8);
  info.writeUInt32LE(crc32(data), 10);
  info.writeUInt32LE(packed.length, 14);
  info.writeUInt32LE(data.length, 18);
  info.writeUInt16LE(entry.length, 22);

  const local = Buffer.alloc(4);
  local.writeUInt32LE(0x04034b50);
  parts.push(local, info, entry, packed);

  const central = Buffer.alloc(6);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(offset, 10);
  directory.push(central, info, tail, entry);

  offset += 30 + entry.length + packed.length;
}

const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.reduce((total, part) => total + part.length, 0), 12);
end.writeUInt32LE(offset, 16);

const output = join('releases', `${name}-${version}-itch.zip`);
mkdirSync('releases', { recursive: true });
writeFileSync(output, Buffer.concat([...parts, ...directory, end]));
console.log(`\nDone: ${output} (${files.length} files)`);
