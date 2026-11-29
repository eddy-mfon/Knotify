import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, '..');
const repoRoot = path.resolve(frontendRoot, '..');
const backendRoot = path.join(repoRoot, 'Backend');

test('uvicorn is pinned to 0.55.0 and main.py uses the compatible run() API', async () => {
  const requirements = fs.readFileSync(
    path.join(backendRoot, 'requirements.txt'),
    'utf8',
  );

  // uvicorn 0.55.0 drops Python 3.10 and changes request-target logging, so the
  // backend must not float onto it accidentally through an unpinned requirement.
  assert.match(requirements, /^uvicorn==0\.55\.0$/m);

  const mainSource = fs.readFileSync(path.join(backendRoot, 'main.py'), 'utf8');

  // uvicorn.run() still accepts the import-string based API used by the app;
  // guard the launch call so an API bump cannot silently break `python main.py`.
  assert.match(mainSource, /uvicorn\.run\(\s*["']main:app["']/);
  assert.match(mainSource, /host\s*=\s*["']0\.0\.0\.0["']/);
  assert.match(mainSource, /port\s*=\s*5500\b/);
  assert.match(mainSource, /reload\s*=\s*True\b/);
});
