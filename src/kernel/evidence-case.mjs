import { createHash } from 'node:crypto';
import { analyzeEvidenceCase, serializeAnalysis } from './evidence-analysis.mjs';

export { renderEvidenceBrief } from './evidence-analysis.mjs';

export function buildEvidenceCase(input) {
  const result = analyzeEvidenceCase(input);
  const revision = createHash('sha256').update(serializeAnalysis(result)).digest('hex');
  return { revision, ...result };
}
