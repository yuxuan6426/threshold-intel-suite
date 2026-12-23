import { createHash } from 'node:crypto';
import { readFile, stat, lstat } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { readJsonOrDefault, writeJson } from './workspace-pointer.mjs';

export function sha256Bytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export async function sha256File(path) {
  const bytes = await readFile(path);
  return { sha256: sha256Bytes(bytes), bytes: bytes.length };
}

async function describeArtifacts(paths, baseDir) {
  const items = [];
  for (const item of paths ?? []) {
    const absPath = resolve(baseDir, typeof item === 'string' ? item : item.path);
    const info = await stat(absPath);
    if (!info.isFile()) throw new Error(`Receipt artifact must be a regular file: ${absPath}`);
    const digest = await sha256File(absPath);
    items.push({
      path: relative(baseDir, absPath).replace(/\\/gu, '/'),
      role: typeof item === 'object' && item.role ? item.role : 'artifact',
      bytes: digest.bytes,
      sha256: digest.sha256,
    });
  }
  return items;
}

export async function createTaskReceipt({
  cell,
  version = '1.0.0',
  taskId,
  workspaceRoot,
  inputs = [],
  outputs = [],
  checks = {},
  createdAt = new Date().toISOString(),
}) {
  if (!cell?.trim()) throw new Error('Receipt requires cell slug.');
  if (!taskId?.trim()) throw new Error('Receipt requires taskId.');
  const baseDir = resolve(workspaceRoot || process.cwd());
  return {
    schemaVersion: 1,
    kind: 'skill-cell-receipt',
    cell: cell.trim(),
    version,
    taskId: taskId.trim(),
    createdAt,
    inputs: await describeArtifacts(inputs, baseDir),
    outputs: await describeArtifacts(outputs, baseDir),
    checks,
  };
}

export async function writeTaskReceipt(receiptPath, options) {
  const target = resolve(receiptPath);
  const workspaceRoot = options.workspaceRoot ? resolve(options.workspaceRoot) : dirname(target);
  const receipt = await createTaskReceipt({ ...options, workspaceRoot });
  await writeJson(target, receipt);
  return { receiptPath: target, receipt };
}

export async function verifyUpstreamReceipt(receiptPath, { workspaceRoot, requiredChecks = [] } = {}) {
  const target = resolve(receiptPath);
  const receipt = await readJsonOrDefault(target);
  const issues = [];

  if (receipt?.kind !== 'skill-cell-receipt' || receipt?.schemaVersion !== 1) {
    issues.push('回执格式不受支持（需为 skill-cell-receipt v1）。');
    return { ok: false, receipt, issues };
  }

  const baseDir = workspaceRoot ? resolve(workspaceRoot) : dirname(target);
  for (const key of requiredChecks) {
    if (receipt.checks?.[key] !== true) {
      issues.push(`上游回执缺少必过检查项或未通过：${key}`);
    }
  }

  if (!Array.isArray(receipt.outputs) || receipt.outputs.length === 0) {
    issues.push('回执需列出至少一个输出文件。');
    return { ok: false, receipt, issues };
  }
  const seen = new Set();
  for (const output of receipt.outputs) {
    if (typeof output?.path !== 'string' || !output.path.trim()
        || !Number.isSafeInteger(output.bytes) || output.bytes < 0
        || typeof output.sha256 !== 'string' || !/^[0-9a-f]{64}$/u.test(output.sha256)) {
      issues.push('回执中有不完整的文件记录。');
      continue;
    }
    const absPath = resolve(baseDir, output.path);
    const id = process.platform === 'win32' ? absPath.toLowerCase() : absPath;
    if (seen.has(id)) {
      issues.push('回执中有重复文件。');
      continue;
    }
    seen.add(id);
    try {
      const file = await lstat(absPath);
      if (!file.isFile() || file.isSymbolicLink()) {
        issues.push('产物应为普通文件。');
        continue;
      }
      const digest = await sha256File(absPath);
      if (digest.sha256 !== output.sha256 || digest.bytes !== output.bytes) {
        issues.push(`产物指纹不匹配（疑似被篡改或未同步更新）：${output.path}`);
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        issues.push(`上游回执声明的产物文件缺失：${output.path}`);
      } else {
        throw error;
      }
    }
  }

  return { ok: issues.length === 0, receipt, issues };
}
