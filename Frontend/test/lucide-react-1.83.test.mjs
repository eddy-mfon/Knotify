import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, '..');
const srcRoot = path.join(frontendRoot, 'src');

// Icons removed from lucide-react's lab set in 1.83.0. The app must not import
// any of them, because the import would become undefined after the bump.
const REMOVED_LAB_ICONS = new Set([
  'BowlChopsticks',
  'Burger',
  'CardCredit',
  'Football',
  'PacManGhost',
]);

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    return /\.(?:ts|tsx|mts|cts)$/.test(entry.name) ? [fullPath] : [];
  });
}

function lucideImports(source) {
  const names = [];
  const pattern = /import\s+(?:type\s+)?[^;]*?\s+from\s+['"]lucide-react['"]/g;
  for (const statement of source.match(pattern) ?? []) {
    const clause = statement.match(/\{([\s\S]*?)\}/)?.[1];
    if (!clause) continue;
    for (const specifier of clause.split(',')) {
      const name = specifier.trim().split(/\s+as\s+/)[0]?.trim();
      if (name) names.push(name);
    }
  }
  return names;
}

test('lucide-react 1.83.0 is installed and no removed lab icons are imported', async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(frontendRoot, 'package.json'), 'utf8'));
  const lock = JSON.parse(
    fs.readFileSync(path.join(frontendRoot, 'package-lock.json'), 'utf8'),
  );

  assert.equal(pkg.dependencies['lucide-react'], '^1.83.0');
  assert.equal(lock.packages['node_modules/lucide-react']?.version, '1.83.0');

  const imported = new Set();
  for (const file of sourceFiles(srcRoot)) {
    for (const name of lucideImports(fs.readFileSync(file, 'utf8'))) {
      imported.add(name);
    }
  }

  const removedInUse = [...imported].filter((name) => REMOVED_LAB_ICONS.has(name));
  assert.deepEqual(
    removedInUse,
    [],
    `source still imports icons removed in lucide-react 1.83.0: ${removedInUse.join(', ')}`,
  );

  // Only exercise the package when it is installed in this runner. The
  // MailSend icon is new in 1.83.0, so this assertion fails on the old 1.75.0.
  let lucide;
  try {
    lucide = await import('lucide-react');
  } catch {
    return;
  }

  assert.ok(lucide.MailSend, 'lucide-react 1.83.0 should export the new MailSend icon');
  for (const name of imported) {
    assert.ok(lucide[name], `imported icon ${name} is missing from lucide-react`);
  }
});
