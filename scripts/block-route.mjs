import { checkOverrides } from '../packages/components-html/src/shared/consumer-options.js';
import fs from 'node:fs';
import path from 'node:path';

export const blockReference = 'references/blocks/index.json';

export function readBlocks(skillRoot) {
  return JSON.parse(fs.readFileSync(path.join(skillRoot, blockReference), 'utf8')).blocks;
}

export function blockRegion(block, pattern) {
  return block.regionsByPattern?.[pattern.id] ?? block.region;
}

export function applicableBlock(block, pattern, region) {
  const owner = blockRegion(block, pattern);
  return (block.patterns ?? [block.pattern]).includes(pattern.id)
    && pattern.paneOrder.includes(owner) && (!region || owner === region);
}

// Pattern-owned navigation and titlebar use their existing structural inputs.
export const contentBlocks = Object.freeze({
  'card': 'renderCard',
  'grouped-mail-list': 'renderGroupedMailList',
  'icon-button-group': 'renderIconButtonGroup',
  'collapsible-navigation-group': 'renderCollapsibleNavigationGroup',
});

export function checkBlockOptions(block, options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw Error('BLOCK_OPTIONS: ' + block);
  checkOverrides(options);
  if (block === 'card' && !['mail','schedule','checkbox','schedule-card','checkbox-card'].includes(options.type ?? 'mail')) {
    throw Error('CARD_TYPE: use list-card with items for a collection');
  }
}

export function blockTypes(input) {
  const ids = new Set();
  function visit(node) {
    if (node.kind === 'block') {
      if (!Object.hasOwn(contentBlocks, node.block)) throw Error('UNKNOWN_BLOCK: ' + node.block);
      ids.add(node.block);
    }
    node.children?.forEach(visit);
  }
  for (const region of Object.values(input?.composition?.regions ?? {})) region.forEach(visit);
  for (const slot of Object.values(input?.patternShell?.navigation?.slots ?? {})) slot.forEach(visit);
  return [...ids].sort();
}

export function resolveBlocks(skillRoot, route, workflow, pattern, selectedId) {
  const allowedIds = new Set(route.blockCandidates ?? []);
  const candidates = allowedIds.size ? readBlocks(skillRoot)
    .filter(block => allowedIds.has(block.id) && block.workflows.includes(workflow) && applicableBlock(block, pattern))
    .map(block => ({...block, region: blockRegion(block, pattern)})) : [];
  const block = candidates.find(candidate => candidate.id === selectedId);
  if (selectedId && !block) {
    throw new Error(`BLOCK_NOT_APPLICABLE: ${selectedId} / ${workflow} / ${route.id} / ${pattern.id}`);
  }
  return {
    candidates: candidates.map(({ id, title, region, when }) => ({ id, title, region, when })),
    block,
  };
}
