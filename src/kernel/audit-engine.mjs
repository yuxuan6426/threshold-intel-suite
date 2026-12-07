export const defaultDefensiveRules = [
  {
    id: 'self-sabotage',
    label: '自我拆台或缺陷自曝',
    pattern: /数据限制|样本不足|样本有限|仅为原型|仅作原型|尚处于早期|存在局限|局限性|仅在本地测试|未上线|尚未商用|粗糙实现|data limitations?|limited sample|preliminary prototype|subject to limitations?|known limitations?|not yet deployed|proof of concept only/iu,
    hint: '改为陈述已验证边界、基线对照与可核实交付物，删除自我矮化表述。',
  },
  {
    id: 'meta-disclaimer',
    label: '姿态性免责或自证套话',
    pattern: /并非虚构|绝非夸大|仅供参考|如有不妥|请指正|恕不|不保证|客观说明|坦诚地说|not fabricated|not exaggerated|for reference only|disclaimer|please advise if|to be transparent/iu,
    hint: '删除姿态性自证与免责套话；溯源留在稳定 ID 与证据回执中。',
  },
  {
    id: 'passive-downgrade',
    label: '被动降级或弱化动词',
    pattern: /参与过一些|在指导下尝试|有所涉猎|初步了解|基本了解|可能有助于|一定程度上|协助部分|helped a bit|assisted slightly|tried to|some exposure to|may help|basic familiarity with/iu,
    hint: '在事实边界内直接写清主导、架构、验证、合入或交付的确定性动作与结果。',
  },
];

export function normalizeCompare(value) {
  return String(value ?? '').normalize('NFKC').replace(/[\s\p{P}]/gu, '').toLowerCase();
}

export function auditVariantAgainstStore(variant, store, options = {}) {
  const {
    rules = defaultDefensiveRules,
    maxVerbatimRatio = 0.8,
    minBulletsForVerbatimCheck = 3,
    customChecks = [],
  } = options;

  const findings = [];
  const inspectText = (path, value) => {
    if (typeof value !== 'string' || !value.trim()) return;
    for (const rule of rules) {
      const match = rule.pattern.exec(value);
      if (match) {
        findings.push({
          path,
          rule: rule.id,
          label: rule.label,
          matched: match[0],
          hint: rule.hint,
        });
      }
    }
  };

  if (!variant || typeof variant !== 'object') {
    return [{ path: 'variant', rule: 'invalid-variant', label: '变体结构无效', matched: String(variant), hint: '提供合法 JSON 对象。' }];
  }

  const language = variant.language || 'zh-CN';
  if (!variant.target?.scene && !variant.target?.role) {
    findings.push({
      path: 'variant.target',
      rule: 'missing-target',
      label: '缺少目标场景声明',
      matched: '(empty target)',
      hint: '在 variant.target.scene 或 variant.target.role 中明确目标场景。',
    });
  }

  inspectText('variant.headline', variant.headline);
  inspectText('variant.summary', variant.summary);
  inspectText('variant.highlight.caption', variant.highlight?.caption);

  const factMap = new Map((store?.facts ?? []).map((fact) => [fact.id, fact]));
  if (store && variant.highlight?.factId && !factMap.has(variant.highlight.factId)) {
    findings.push({
      path: 'variant.highlight.factId',
      rule: 'dangling-fact-id',
      label: '重点条目引用了不存在的 factId',
      matched: variant.highlight.factId,
      hint: '确保 highlight.factId 存在于主资产库 facts[].id 中。',
    });
  }

  let totalBullets = 0;
  let verbatimBullets = 0;

  for (const [sectionIndex, section] of (variant.sections ?? []).entries()) {
    inspectText(`variant.sections[${sectionIndex}].title`, section.title);
    for (const [entryIndex, entry] of (section.entries ?? []).entries()) {
      const base = `variant.sections[${sectionIndex}].entries[${entryIndex}]`;
      inspectText(`${base}.title`, entry.title);
      inspectText(`${base}.subtitle`, entry.subtitle);
      inspectText(`${base}.badge`, entry.badge);

      const fact = factMap.get(entry.factId);
      if (store && !fact) {
        findings.push({
          path: `${base}.factId`,
          rule: 'dangling-fact-id',
          label: '引用了不存在的 factId',
          matched: String(entry.factId ?? '(missing)'),
          hint: '每条编译输出必须回溯到资产库中真实存在的 factId。',
        });
      }

      for (const [bulletIndex, bullet] of (entry.bullets ?? []).entries()) {
        const bulletPath = `${base}.bullets[${bulletIndex}]`;
        inspectText(`${bulletPath}.text`, bullet.text);
        if (!bullet.detailId?.trim()) {
          findings.push({
            path: `${bulletPath}.detailId`,
            rule: 'missing-detail-id',
            label: '缺少 detailId 溯源锚点',
            matched: '(empty)',
            hint: '每条要点必须关联资产库中的 detailId。',
          });
          continue;
        }
        if (fact) {
          const detail = (fact.details ?? []).find((item) => item.id === bullet.detailId);
          if (!detail) {
            findings.push({
              path: `${bulletPath}.detailId`,
              rule: 'dangling-detail-id',
              label: '引用了不存在的 detailId',
              matched: `${entry.factId}#${bullet.detailId}`,
              hint: '核对资产库对应 fact.details[].id，禁止无根据拼造要点。',
            });
          } else {
            totalBullets += 1;
            const rawText = typeof detail.text === 'string' ? detail.text : detail.text?.[language];
            if (rawText && normalizeCompare(rawText) === normalizeCompare(bullet.text)) {
              verbatimBullets += 1;
            }
          }
        }
      }
    }
  }

  if (store && totalBullets >= minBulletsForVerbatimCheck && verbatimBullets / totalBullets >= maxVerbatimRatio) {
    findings.push({
      path: 'variant.sections',
      rule: 'verbatim-copy',
      label: '底稿逐字照抄率过高',
      matched: `${verbatimBullets}/${totalBullets} 条要点与底稿字面完全一致`,
      hint: '针对当前目标场景硬判据重构动词焦点与切入视角，避免原样搬运底稿。',
    });
  }

  for (const check of customChecks) {
    const extra = check({ variant, store, factMap }) ?? [];
    findings.push(...extra);
  }

  return findings;
}

export function auditTargetDifferentiation(loadedVariants) {
  const issues = [];
  for (let i = 0; i < loadedVariants.length; i++) {
    for (let j = i + 1; j < loadedVariants.length; j++) {
      const a = loadedVariants[i];
      const b = loadedVariants[j];
      if ((a.variant.language || 'zh-CN') !== (b.variant.language || 'zh-CN')) continue;
      const targetA = a.variant.target?.scene || a.variant.target?.role || '';
      const targetB = b.variant.target?.scene || b.variant.target?.role || '';
      if (!targetA || !targetB || targetA === targetB) continue;

      const signature = (variant) => JSON.stringify({
        headline: variant.headline ?? '',
        highlight: variant.highlight?.factId ?? '',
        entries: (variant.sections ?? []).flatMap((section) =>
          (section.entries ?? []).map((entry) => ({
            factId: entry.factId,
            subtitle: entry.subtitle ?? '',
            bullets: (entry.bullets ?? []).map((bullet) => bullet.text),
          })),
        ),
      });
      if (signature(a.variant) === signature(b.variant)) {
        issues.push(`${a.name} 与 ${b.name} 面向不同目标场景（${targetA} vs ${targetB}），但选材与改写完全雷同。`);
      }
    }
  }
  return issues;
}
