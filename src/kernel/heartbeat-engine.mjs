import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, open, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { readJsonOrDefault, writeJson } from './workspace-pointer.mjs';

const execFileAsync = promisify(execFile);

export async function withHeartbeatLock(lockPath, fn, { staleMs = 15 * 60 * 1000 } = {}) {
  const target = resolve(lockPath);
  await mkdir(dirname(target), { recursive: true });

  const tryOpen = async () => {
    try {
      const handle = await open(target, 'wx');
      await handle.writeFile(JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }) + '\n', 'utf8');
      await handle.close();
      return true;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const info = await stat(target).catch(() => null);
      if (info && Date.now() - info.mtimeMs > staleMs) {
        await rm(target, { force: true });
        const retryHandle = await open(target, 'wx');
        await retryHandle.writeFile(JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }) + '\n', 'utf8');
        await retryHandle.close();
        return true;
      }
      return false;
    }
  };

  const acquired = await tryOpen();
  if (!acquired) {
    return { locked: false, reason: 'already-running' };
  }
  try {
    const result = await fn();
    return { locked: true, result };
  } finally {
    await rm(target, { force: true }).catch(() => {});
  }
}

async function countPendingInCell(cellConfig) {
  const root = resolve(cellConfig.path);
  const inboxPath = join(root, cellConfig.inboxRelativePath || 'private/growth-inbox.json');
  const inbox = await readJsonOrDefault(inboxPath, () => ({ intakeLog: [] }));
  return (inbox.intakeLog ?? []).filter((item) => item.status === 'pending').length;
}

export async function evaluateHeartbeatDue({
  state,
  registry,
  nowMs = Date.now(),
  minIntervalHours = 12,
  maxIntervalHours = 24,
  force = false,
}) {
  if (force) return { due: true, reason: 'forced' };
  const lastMs = state?.lastHeartbeatAt ? Date.parse(state.lastHeartbeatAt) : 0;
  if (!lastMs || Number.isNaN(lastMs)) {
    return { due: true, reason: 'initial-heartbeat' };
  }
  const elapsedHours = (nowMs - lastMs) / (1000 * 60 * 60);
  if (elapsedHours < minIntervalHours) {
    return { due: false, reason: 'within-cooldown-window', elapsedHours };
  }
  if (elapsedHours >= maxIntervalHours) {
    return { due: true, reason: 'max-interval-patrol-due', elapsedHours };
  }

  // Between minIntervalHours and maxIntervalHours: check activity delta (like Claude AutoDream)
  let pendingTotal = 0;
  for (const cell of registry?.cells ?? []) {
    if (cell.enabled === false) continue;
    pendingTotal += await countPendingInCell(cell).catch(() => 0);
  }
  if (pendingTotal > 0) {
    return { due: true, reason: `activity-delta-pending(${pendingTotal})`, elapsedHours, pendingTotal };
  }
  if ((state?.lastDegradedCount ?? 0) > 0) {
    return { due: true, reason: 'previous-degraded-retry', elapsedHours };
  }
  return { due: false, reason: 'no-delta-in-window', elapsedHours };
}

async function hashTreeSnapshot(dirPath) {
  const ignoredDirs = new Set(['.git', '.venv', '__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache', 'node_modules']);
  const envTemplates = new Set(['.env.example', '.env.sample', '.env.template', '.env.defaults']);
  const digests = {};

  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        if (!ignoredDirs.has(entry.name.toLowerCase())) await walk(full);
      } else if (entry.isFile()) {
        const lower = entry.name.toLowerCase();
        if (lower === '.env' || (lower.startsWith('.env.') && !envTemplates.has(lower))) continue;
        if (lower.endsWith('.pyc') || lower.endsWith('.pyo')) continue;
        const bytes = await readFile(full);
        digests[relative(dirPath, full).replace(/\\/gu, '/')] = createHash('sha256').update(bytes).digest('hex');
      }
    }
  }

  await walk(dirPath);
  return digests;
}

async function inspectSkillBodiesMirrorBridge(bridgeConfig) {
  const manifestPath = resolve(bridgeConfig.manifestPath);
  const workspaceRoot = dirname(manifestPath);
  const manifest = await readJsonOrDefault(manifestPath, () => ({ skills: [] }));
  let alignedCount = 0;
  const drifted = [];

  for (const item of manifest.skills ?? []) {
    const sourceDir = resolve(item.source);
    const mirrorDir = join(workspaceRoot, item.name, 'skill');
    try {
      const [srcHashes, mirHashes] = await Promise.all([
        hashTreeSnapshot(sourceDir),
        hashTreeSnapshot(mirrorDir),
      ]);
      const srcKeys = Object.keys(srcHashes);
      const same =
        srcKeys.length === Object.keys(mirHashes).length &&
        srcKeys.every((k) => srcHashes[k] === mirHashes[k]);
      if (same) alignedCount += 1;
      else drifted.push({ name: item.name, reason: 'hash-drift' });
    } catch {
      drifted.push({ name: item.name, reason: 'missing-source-or-mirror' });
    }
  }

  return {
    slug: bridgeConfig.slug || 'skill-bodies-mirrors',
    mode: 'skill-bodies-mirror',
    status: drifted.length === 0 ? 'healthy' : 'needs-sync',
    totalRegistered: (manifest.skills ?? []).length,
    alignedCount,
    drifted,
  };
}

async function runSingleRegisteredCell(cell, trigger) {
  const cellRoot = resolve(cell.path);
  const exists = await stat(cellRoot).then((s) => s.isDirectory()).catch(() => false);
  if (!exists) {
    return { slug: cell.slug, mode: cell.mode, path: cellRoot, status: 'missing-workspace' };
  }

  if (cell.mode === 'asc-pulse') {
    const pulseScript = join(cellRoot, cell.pulseScript || 'scripts/pulse.mjs');
    const args = [pulseScript, '--json', '--trigger', trigger];
    if (cell.skipDefaultHarnesses) args.push('--skip-harnesses');
    let rawStdout = '';
    try {
      const { stdout } = await execFileAsync(process.execPath, args, {
        cwd: cellRoot,
        timeout: 60_000,
      });
      rawStdout = stdout;
    } catch (error) {
      if (error.stdout) rawStdout = String(error.stdout);
      else throw error;
    }
    const parsed = JSON.parse(rawStdout.trim().split('\n').at(-1));
    return {
      slug: cell.slug,
      mode: 'asc-pulse',
      path: cellRoot,
      status: parsed.status,
      auditPassed: parsed.auditPassed,
      auditIssues: parsed.auditIssues ?? [],
      healed: parsed.healed ?? [],
      prunedFilesCount: parsed.prunedFilesCount ?? 0,
      dream: parsed.dream ?? { mergedIds: [], deduplicatedIds: [], revertCommands: [] },
    };
  }

  if (cell.mode === 'legacy-audit') {
    const auditScript = join(cellRoot, cell.auditScript || 'scripts/audit-copy.mjs');
    let auditPassed = true;
    let auditOutput = '';
    try {
      const { stdout } = await execFileAsync(process.execPath, [auditScript], {
        cwd: cellRoot,
        timeout: 60_000,
      });
      auditOutput = stdout.trim();
    } catch (error) {
      auditPassed = false;
      auditOutput = (error.stderr || error.message || '').trim();
    }
    const pendingCount = await countPendingInCell(cell).catch(() => 0);
    return {
      slug: cell.slug,
      mode: 'legacy-audit',
      path: cellRoot,
      status: auditPassed ? 'healthy' : 'degraded',
      auditPassed,
      pendingInboxCount: pendingCount,
      note: auditOutput.split('\n')[0] || '',
    };
  }

  if (cell.mode === 'skill-bodies-mirror') {
    return inspectSkillBodiesMirrorBridge(cell);
  }

  return { slug: cell.slug, mode: cell.mode, path: cellRoot, status: 'unsupported-mode' };
}

export function renderHeartbeatDigestMarkdown(report) {
  const lines = [
    `# 主工作区心跳晨报（Master Heartbeat Digest）`,
    '',
    `- **起搏时间**：\`${report.beatAt}\`（触发原因：\`${report.reason}\`）`,
    `- **巡检总览**：共巡检 **${report.results.length}** 个单元 · 异常/降级 **${report.degradedCount}** 个 · 新做梦合入记忆 **${report.totalMergedCount}** 条`,
    '',
    '## 各套件脉搏与体检明细',
    '',
    '| 单元标识 | 模式 | 状态 | 自愈与做梦摘要 |',
    '| --- | --- | --- | --- |',
  ];

  const allReverts = [];
  for (const item of report.results) {
    let detail = '';
    if (item.mode === 'asc-pulse') {
      const merged = item.dream?.mergedIds ?? [];
      const dedup = item.dream?.deduplicatedIds ?? [];
      const healed = item.healed ?? [];
      detail = [
        `audit=${item.auditPassed ? '通过' : '失败'}`,
        healed.length ? `自愈链接(${healed.join(',')})` : null,
        merged.length ? `自动合入[${merged.join(', ')}]` : '无新收件',
        dedup.length ? `去重(${dedup.length})` : null,
      ].filter(Boolean).join(' · ');
      for (const cmd of item.dream?.revertCommands ?? []) {
        allReverts.push({ slug: item.slug, cmd });
      }
    } else if (item.mode === 'legacy-audit') {
      detail = `只读审计=${item.auditPassed ? '通过' : '失败'} · 待核收件=${item.pendingInboxCount}`;
    } else if (item.mode === 'skill-bodies-mirror') {
      detail = `镜像对齐 ${item.alignedCount}/${item.totalRegistered}` +
        (item.drifted.length ? ` · 漂移: ${item.drifted.map((d) => d.name).join(', ')}` : '');
    } else {
      detail = item.path || '';
    }
    lines.push(`| \`${item.slug}\` | \`${item.mode}\` | **${item.status}** | ${detail} |`);
  }

  if (allReverts.length > 0) {
    lines.push('', '## 本轮做梦自动合入的一键回滚口令（按需执行）', '');
    for (const rev of allReverts) {
      lines.push(`- \`${rev.slug}\`：\`${rev.cmd}\``);
    }
  }

  lines.push('');
  return lines.join('\n');
}

export async function executeMasterHeartbeat({
  hubRoot,
  registryPath,
  stateDir,
  force = false,
  trigger = 'scheduled',
}) {
  const root = resolve(hubRoot);
  const regFile = resolve(registryPath || join(root, 'hub-registry.json'));
  const stDir = resolve(stateDir || join(root, 'state'));
  const lockPath = join(stDir, 'heartbeat.lock');
  const statePath = join(stDir, 'heartbeat-state.json');
  const digestPath = join(stDir, 'latest-digest.md');

  return withHeartbeatLock(lockPath, async () => {
    const registry = await readJsonOrDefault(regFile, () => ({
      schemaVersion: 1,
      minIntervalHours: 12,
      maxIntervalHours: 24,
      cells: [],
    }));
    const prevState = await readJsonOrDefault(statePath, () => ({}));

    const gate = await evaluateHeartbeatDue({
      state: prevState,
      registry,
      minIntervalHours: registry.minIntervalHours ?? 12,
      maxIntervalHours: registry.maxIntervalHours ?? 24,
      force,
    });

    if (!gate.due) {
      return { executed: false, reason: gate.reason, elapsedHours: gate.elapsedHours };
    }

    const beatAt = new Date().toISOString();
    const results = [];
    for (const cell of registry.cells ?? []) {
      if (cell.enabled === false) continue;
      try {
        results.push(await runSingleRegisteredCell(cell, trigger));
      } catch (error) {
        results.push({
          slug: cell.slug,
          mode: cell.mode,
          path: cell.path,
          status: 'error',
          error: error.message,
        });
      }
    }

    const degradedCount = results.filter((r) =>
      ['degraded', 'error', 'missing-workspace'].includes(r.status),
    ).length;
    const totalMergedCount = results.reduce(
      (sum, r) => sum + (r.dream?.mergedIds?.length ?? 0),
      0,
    );

    const report = {
      schemaVersion: 1,
      kind: 'master-heartbeat-state',
      beatAt,
      trigger,
      reason: gate.reason,
      degradedCount,
      totalMergedCount,
      results,
    };

    const digestMd = renderHeartbeatDigestMarkdown(report);
    const nextState = {
      lastHeartbeatAt: beatAt,
      lastReason: gate.reason,
      lastDegradedCount: degradedCount,
      lastMergedCount: totalMergedCount,
      totalBeats: (prevState.totalBeats ?? 0) + 1,
      latestReport: report,
    };

    await mkdir(stDir, { recursive: true });
    await writeJson(statePath, nextState);
    await writeFile(digestPath, digestMd, 'utf8');

    return { executed: true, report, digestPath, statePath };
  });
}
