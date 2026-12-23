import { readFileSync } from 'node:fs';
import { buildEvidenceCase, renderEvidenceBrief } from '../src/kernel/evidence-case.mjs';
import { makeScenario, scenarios } from '../src/kernel/scenarios.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/gu, '\n');
const sample = JSON.parse(read('examples/trade-evidence-case.json'));
const help = [
  'node scripts/case-lab.mjs list',
  'node scripts/case-lab.mjs <input|show|brief> <case-id> [zh-CN|en for brief]',
  'node scripts/case-lab.mjs browser',
].join('\n');

// Concatenate only the three known pure modules. Fail the build if a new
// import slips in. No reader data, filesystem access or runtime eval.
function browser() {
  const blocks = [];
  for (const [file, names] of [
    ['evidence-planner', ['planEvidence']],
    ['evidence-analysis', ['analyzeEvidenceCase', 'serializeAnalysis', 'renderEvidenceBrief']],
    ['scenarios', ['makeScenario', 'scenarios']],
  ]) {
    const js = read('src/kernel/' + file + '.mjs')
      .replace(/^import \{ planEvidence \} from '\.\/evidence-planner\.mjs';\n/u, '')
      .replace(/^export (?=function |const )/gmu, '');
    if (/^\s*(?:import|export)\b/mu.test(js)) throw new Error('Review browser module ' + file);
    const members = '{' + names.join(', ') + '}';
    blocks.push('const ' + members + ' = (()=>{\n' + js + '\nreturn ' + members + ';\n})();\n');
  }
  return 'window.ThresholdEvidence = (()=>{\n"use strict";\n' + blocks.join('')
    + 'return { sample: ' + JSON.stringify(sample) + ', analyzeEvidenceCase, serializeAnalysis, '
    + 'renderEvidenceBrief, makeScenario, scenarios };\n})();\n';
}

try {
  const args = process.argv.slice(2);
  const [action = 'list', key, language = 'zh-CN'] = args;
  const print = value => process.stdout.write(JSON.stringify(value, null, 2) + '\n');
  if (action === 'list' && args.length <= 1) print(scenarios.map(([id, zh, en]) => ({ id, zh, en })));
  else if (action === 'browser' && args.length === 1) process.stdout.write(browser());
  else if (['--help', '-h'].includes(action)) console.log(help);
  else if (['show', 'input', 'brief'].includes(action) && key && args.length <= (action === 'brief' ? 3 : 2)) {
    const input = makeScenario(sample, key);
    if (action === 'input') print(input);
    else if (action === 'show') print(buildEvidenceCase(input));
    else process.stdout.write(renderEvidenceBrief(buildEvidenceCase(input), { language }));
  } else throw new Error(help);
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
