#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,catalog} from './consumer-lib.mjs';
import {pageTitlebarPolicy} from './titlebar-scene.mjs';
import {navigationSlotRequired} from './pattern-contract-lib.mjs';
const rawArgs=process.argv.slice(2);
if(!rawArgs.length||rawArgs.includes('--help')||rawArgs.includes('-h')){
 console.log('discover-page.mjs --task "<任务>" [--pattern <ID>] [--pattern-reason "<原因>"] [--block <ID> [--block-only]] [--interaction secondary-page] [--capabilities <cap,...>] [--pretty]');
 process.exit(0);
}
const pretty=rawArgs.includes('--pretty');
const blockOnly=rawArgs.includes('--block-only');
if(blockOnly && !rawArgs.includes('--block')) throw Error('--block-only requires --block <ID>');
const args=rawArgs.filter(arg=>arg!=='--pretty' && arg!=='--block-only');
const cp=spawnSync(process.execPath,[path.join(ROOT,'scripts/resolve-context.mjs'),...args,'--discover','--repo',ROOT,'--skill-root',ROOT],{cwd:ROOT,encoding:'utf8',maxBuffer:20*1024*1024});
if(cp.status!==0){
 const err=cp.stderr||cp.stdout;
 const taskIdx=args.indexOf('--task');
 const query=taskIdx>=0?args[taskIdx+1]:'';
 if(/No task route matches/.test(err)){
  const routes=JSON.parse(fs.readFileSync(path.join(ROOT,'references/index/task-routes.source.json'),'utf8')).routes;
  console.log(JSON.stringify({
   matched:false,
   query,
   error:'NO_TASK_ROUTE_MATCH',
   availableRoutes:routes.map(r=>({id:r.id,defaultPattern:r.layout,allowedPatterns:r.allowedPatterns,sampleAliases:r.aliases.slice(0,5)})),
   next:`Choose a matching --task-route <id> or pass explicit --pattern <pattern-id> --capabilities <cap,...>, e.g.: node scripts/discover-page.mjs --task ${JSON.stringify(query||'自定义页面')} --pattern pattern-a-two-pane --capabilities titlebar,primary-navigation-item,button`
  },null,pretty?2:0));
  process.exit(0);
 }
 if(/Ambiguous task route/.test(err)){
  const match=err.match(/Candidates:\s*([^.]+)/);
  const candidates=match?match[1].split(',').map(s=>s.trim()).filter(Boolean):[];
  console.log(JSON.stringify({
   matched:false,
   ambiguous:true,
   query,
   error:'AMBIGUOUS_TASK_ROUTE',
   candidates,
   next:candidates.length?`Rerun with --task-route ${candidates[0]} (or another candidate from candidates)`:'Rerun with --task-route <route-id>'
  },null,pretty?2:0));
  process.exit(0);
 }
 const errorLine=err.split('\n').find(line=>/^Error:/.test(line.trim()))||err.trim();
 console.error(errorLine);
 process.exit(1);
}
const c=JSON.parse(cp.stdout);
if(!c.route?.allowedPatterns?.length)throw Error('Missing allowed Pattern decisions in resolved context');
if (blockOnly) {
  const {id,region,placement,example,examples} = c.block;
  console.log(JSON.stringify({id,pattern:c.layout.id,region,placement,example,examples},null,pretty?2:0));
  process.exit(0);
}
const pattern = c.layout.contract;
const navigationModes = (pattern.navigationModes ?? []).map(mode => ({
  input: {navigationMode: mode.id},
  region: mode.region,
  slots: mode.shellSlots.map(slot => ({
    id: slot.id,
    placement: slot.placement,
    required: navigationSlotRequired(pattern, slot),
    ...(slot.requiredSemanticContexts ? {contexts: slot.requiredSemanticContexts} : {}),
  })),
}));
const rules=catalog().rules;
const {preset,defaultSize,allowedSizes}=pageTitlebarPolicy(ROOT,pattern.id);
const regions=pattern.regions.map(region=>{
 const geometry=pattern.geometry.regions[region.id];
 const axes=Object.fromEntries((geometry?.contentAxes??[]).map(axis=>[axis.id,[axis.inlineStart,axis.inlineEnd]]));
 return [region.id,{width:region.width.token??region.width.mode,scrollOwner:geometry?.scrollBody?.owner??region.scrollOwner,...(Object.keys(axes).length?{axes}:{})}];
});
const titlebar={
 size:{default:defaultSize,allowed:allowedSizes,input:'titlebarSize'},
 owner:'pattern-runtime',
 order:pattern.titleLayer.segments,
 ...(preset.segments.length?{segments:preset.segments.map(segment=>({
  region:segment.id,slot:segment.patternSlot,use:segment.kind,
  context:segment.semanticContext??segment.semanticContexts?.[0],
  ...(segment.businessActionSlot?{actions:{input:'detailActions',slot:segment.businessActionSlot,modes:segment.businessActionModes,default:segment.defaultBusinessActionMode,overflow:segment.overflow},windowControls:'system-managed'}:{}),
 }))}:{})
};
const slots=pattern.slots.map(s=>{
 const contexts=[...new Set([...rules.filter(rule=>rule.requiredSlot===s.id).map(rule=>rule.context),...preset.segments.filter(segment=>segment.patternSlot===s.id).flatMap(segment=>segment.semanticContexts??[segment.semanticContext]).filter(Boolean)])];
 return {id:s.id,owner:s.owner,cardinality:s.cardinality,...(s.placement?{placement:s.placement}:{}),...(s.allowedComponentModes?{allowedComponentModes:s.allowedComponentModes}:{}),...(s.componentOwner?{componentOwner:s.componentOwner}:{}),...(contexts.length?{contexts}:{})};
});
console.log(JSON.stringify({
 workflow:c.route.workflowRouteId,taskRoute:c.route.id,pattern:c.layout.id,defaultPattern:c.patternSelection.default,allowedPatterns:c.route.allowedPatterns,
 ...(c.patternSelection.base?{patternBase:c.patternSelection.base}:{}),alternativePatternRequiresReason:true,
 ...(c.route.domainReference ? {domainReference:c.route.domainReference} : {}),
 ...(c.secondaryPage ? {secondaryPage:c.secondaryPage} : {}),
 regions:pattern.paneOrder,geometry:{owner:pattern.geometry.owner,minimumWindow:pattern.minimumWindow,regions:Object.fromEntries(regions)},
 titlebar,slots,...(c.blockCandidates ? {blockCandidates:c.blockCandidates} : {}),...(c.block ? {block:c.block} : {}),...(navigationModes.length?{navigationModes}:{})
},null,pretty?2:0));
