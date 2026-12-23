import assert from 'node:assert/strict';
import { mkdtempSync, lstatSync, realpathSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
export const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
export function scratch(t) {
  const home = realpathSync(tmpdir());
  const dir = mkdtempSync(join(home, 'threshold-check-'));
  t.after(() => {
    assert.equal(dirname(dir), home);
    assert.equal(realpathSync(dir), dir);
    assert.equal(lstatSync(dir).isSymbolicLink(), false);
    rmSync(dir, { recursive:true, force:true });
  });
  return dir;
}
export function put(file, contents) {
  mkdirSync(dirname(file), { recursive:true });
  writeFileSync(file, contents);
}
export function cli(...args) {
  return spawnSync(process.execPath, args, { cwd:root, windowsHide:true, encoding:'utf8', timeout:20000 });
}
