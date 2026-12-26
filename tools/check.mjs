// Run `node tools/check.mjs`: every file the game needs offline is listed in sw.js, every listed
// file and import exists, and no merge markers are left.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const sw = fs.readFileSync('sw.js', 'utf8');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const code = walk('src').filter((f) => /\.m?js$/.test(f));
const problems = [];
for (const [, f] of sw.matchAll(/'\.\/([^'$]+\.\w+)'/g)) if (!fs.existsSync(f)) problems.push(`sw.js lists a missing file: ${f}`);
// Sounds and set models are listed by name through a template.
// (The two house models are baked but not placed in the city.)
const needed = [...code, ...walk('assets'), ...walk('icons')].filter((f) => !/\.(md|txt)$|(firehouse|garagehouse)\./.test(f));
for (const f of needed) {
  const named = sw.includes(`./${f}`) || (/\.(ogg|bin\.gz)$/.test(f) && sw.includes(`'${path.basename(f).split('.')[0]}'`));
  if (!named) problems.push(`not saved for offline play: ${f}`);
}
for (const f of [...code, 'index.html', 'sw.js']) {
  const text = fs.readFileSync(f, 'utf8');
  if (/^(<{7}|>{7}) /m.test(text)) problems.push(`merge marker in ${f}`);
  if (f.includes('vendor')) continue;
  for (const [, to] of text.matchAll(/(?:from |import\()'(\.[^']+)'/g)) {
    if (!fs.existsSync(path.join(path.dirname(f), to))) problems.push(`${f} imports a missing file: ${to}`);
  }
}
// A module missing from the preload list only loads later than the rest, so keep the list whole.
const page = fs.readFileSync('index.html', 'utf8');
for (const f of code) if (!f.includes('vendor') && !page.includes(`modulepreload" href="${f.split(path.sep).join('/')}"`)) problems.push(`not preloaded in index.html: ${f}`);
// A file on disk but not in git (.gitignore once hid build/) is missing from the live site.
const tracked = new Set(execSync('git ls-files', { encoding: 'utf8' }).split('\n'));
for (const f of needed) if (!tracked.has(f.split(path.sep).join('/'))) problems.push(`not in git: ${f}`);
console.log(problems.join('\n') || 'All good.');
process.exit(problems.length ? 1 : 0);
