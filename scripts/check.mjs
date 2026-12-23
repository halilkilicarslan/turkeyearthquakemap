// Repository checks that need no dependencies: valid JSON, file size, data licences, secrets, links.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, normalize } from 'node:path';

const MAX_BYTES = 5 * 1024 * 1024;
const TEXT = new Set(['.js', '.mjs', '.ts', '.json', '.html', '.css', '.md', '.yml', '.yaml', '.py', '.csv', '']);
const SECRET_FILES = /^(\.env(\..+)?|.+\.(pem|key|p12|pfx))$/;
const SECRET_TEXT = [
  [/AIza[0-9A-Za-z_-]{35}/, 'Google API key'],
  [/\bgh[pousr]_[0-9A-Za-z]{36,}/, 'GitHub token'],
  [/\bsk-[0-9A-Za-z_-]{20,}/, 'API secret key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
];

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter((file) => file && existsSync(file));

const licences = readFileSync('DATA_LICENSES.md', 'utf8');
const licensed = [...licences.matchAll(/`(public\/data\/[^`]+)`/g)].map((match) => match[1]);
const hasLicence = (file) =>
  licensed.some((path) => (path.endsWith('/*') ? file.startsWith(path.slice(0, -1)) : path === file));

const errors = [];
for (const file of files) {
  const { size } = statSync(file);
  if (size > MAX_BYTES) errors.push(`${file}: ${(size / 1024 / 1024).toFixed(1)} MB, limit is 5 MB`);
  if (SECRET_FILES.test(basename(file)) && basename(file) !== '.env.example')
    errors.push(`${file}: secret files must not be committed`);
  if (file.startsWith('public/data/') && !hasLicence(file)) errors.push(`${file}: missing from DATA_LICENSES.md`);
  if (!TEXT.has(extname(file)) || size > MAX_BYTES) continue;

  const text = readFileSync(file, 'utf8');
  for (const [pattern, name] of SECRET_TEXT) if (pattern.test(text)) errors.push(`${file}: looks like a ${name}`);
  if (extname(file) === '.json') {
    try {
      JSON.parse(text);
    } catch (error) {
      errors.push(`${file}: invalid JSON, ${error.message}`);
    }
  }
  if (extname(file) === '.md') {
    for (const [, target] of text.matchAll(/\]\((?!https?:|mailto:|#)([^)#\s]+)[^)]*\)/g)) {
      if (!existsSync(normalize(join(dirname(file), target)))) errors.push(`${file}: broken link to ${target}`);
    }
  }
}

if (errors.length) {
  console.error(errors.map((error) => `✗ ${error}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${files.length} files checked`);
