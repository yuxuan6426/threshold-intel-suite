import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildEvidenceCase, renderEvidenceBrief } from '../src/kernel/evidence-case.mjs';

try {
  const { values } = parseArgs({ options: { case: { type: 'string' }, 'out-dir': { type: 'string' } } });
  if (!values.case || !values['out-dir']) {
    throw new Error('Usage: npm run evidence -- --case <case.json> --out-dir <dir>');
  }
  const input = JSON.parse(readFileSync(values.case, 'utf8').replace(/^\uFEFF/u, ''));
  const result = buildEvidenceCase(input);
  const brief = renderEvidenceBrief(result);
  const outDir = resolve(values['out-dir']);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'evidence.json'), JSON.stringify(result, null, 2) + '\n');
  writeFileSync(join(outDir, 'decision-brief.md'), brief);
  process.stdout.write(JSON.stringify({ revision: result.revision, level: result.selected?.level ?? 'inactive' }) + '\n');
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
