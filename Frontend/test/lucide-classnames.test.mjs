import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, '..');
const repoRoot = path.resolve(frontendRoot, '..');

test('lucide-react is pinned to a version that deduplicates class tokens', async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(frontendRoot, 'package.json'), 'utf8'));
  const lock = JSON.parse(
    fs.readFileSync(path.join(frontendRoot, 'package-lock.json'), 'utf8'),
  );

  assert.equal(pkg.dependencies['lucide-react'], '^1.83.0');
  assert.equal(lock.packages['node_modules/lucide-react']?.version, '1.83.0');

  const requirements = fs.readFileSync(
    path.join(repoRoot, 'Backend', 'requirements.txt'),
    'utf8',
  );
  assert.match(requirements, /^pwdlib\[argon2\]==0\.4\.2$/m);

  // The dependency may not be installed in every runner; when it is, also
  // exercise the public icon API that changed in lucide-react 1.75.0.
  let React;
  let renderToStaticMarkup;
  let ShieldCheck;
  try {
    React = await import('react');
    ({ renderToStaticMarkup } = await import('react-dom/server'));
    ({ ShieldCheck } = await import('lucide-react'));
  } catch {
    return;
  }

  const markup = renderToStaticMarkup(
    React.createElement(ShieldCheck, {
      className: 'knotify-icon knotify-icon accent',
    }),
  );

  const classAttribute = markup.match(/class="([^"]*)"/)?.[1] ?? '';
  const tokens = classAttribute.split(/\s+/).filter(Boolean);

  assert.ok(tokens.includes('knotify-icon'), `custom class missing: ${classAttribute}`);
  assert.equal(
    new Set(tokens).size,
    tokens.length,
    `duplicate class tokens: ${classAttribute}`,
  );
});
