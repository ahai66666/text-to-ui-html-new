import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {ROOT, catalog, read, select, optionsFor, checkSlots} from '../scripts/consumer-lib.mjs';
import {checkBlockOptions, readBlocks} from '../scripts/block-route.mjs';

const run = (script, ...args) => execFileSync(process.execPath, ['scripts/'+script+'.mjs', ...args], {cwd:ROOT, encoding:'utf8'});
const discover = (...args) => JSON.parse(run('discover-page', ...args));
const blocks = Object.fromEntries(readBlocks(ROOT).map(b => [b.id, b]));

test('calendar tasks select a standalone page or embedded mail workbench and scope Block results', () => {
  for (const task of ['日历','日程安排','calendar']) {
    assert.equal(discover('--task',task).pattern, 'pattern-a-two-pane');
  }
  for (const task of ['Coremail项目日历场景','邮件日历','Coremail 日历']) {
    assert.equal(discover('--task',task).pattern, 'pattern-b-three-pane');
  }
  const action = discover('--task','设置','--block','titlebar-action-overflow','--block-only');
  assert.equal(action.region,'main-content');
  assert.ok(action.example.detailActions.length);
  assert.equal(action.geometry,undefined);
  assert.match(run('consumer','find','邮件卡片','--task','邮箱','--region','secondary-list'),/^推荐 Block: card .*--block-only/);
  assert.doesNotMatch(run('consumer','find','邮件卡片','--task','邮箱','--region','main-detail','--type','block'),/^card /m);
  assert.doesNotMatch(run('consumer','find','分组列表','--task','设置','--pattern','pattern-b-three-pane','--type','block'),/^grouped-mail-list /m);
  assert.match(run('consumer','find','组合列表卡片','--limit','1'),/^list-card:/);
});

test('every described example round-trips through the published component or capability', () => {
  const {components,rules} = catalog();
  const plain = components.filter(c => !rules.some(r => r.rendererKey === c.id));
  const examples = text => [...text.matchAll(/^示例: (.+)$/gm)].map(m => JSON.parse(m[1]));
  const rows = examples(run('consumer','describe', ...plain.map(c => c.id)));
  for (const context of new Set(rules.map(r => r.context))) {
    const ids = [...new Set(rules.filter(r => r.context === context).map(r => r.rendererKey))];
    rows.push(...examples(run('consumer','describe', ...ids, '--context',context)));
  }
  assert.equal(rows.length, plain.length+rules.length);
  for (const row of rows) {
    const c = select(row.use,row.context);
    optionsFor(c,row.options);
    checkSlots(c,row.slots);
  }
  const toolbar = examples(run('consumer','describe','toolbar-icon-action','toolbar-icon-text-action','--context','toolbar-action'));
  assert.deepEqual(toolbar.map(t => t.use),['toolbar-icon-action','toolbar-icon-text-action']);
  assert.throws(() => checkBlockOptions('card',{type:'list-card-group'}), /CARD_TYPE/);
  assert.throws(() => checkBlockOptions('card',{items:[{extraAttrs:'custom'}]}), /STYLE_OVERRIDE/);
});

async function render(t, input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'tui-blocks-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  fs.writeFileSync(path.join(dir,'page-input.json'),JSON.stringify(input));
  run('page','build','--project',dir);
  run('page','check','--project',dir);
  const page = await import(pathToFileURL(path.join(dir,'.text-to-ui/build/generated-page.js')).href);
  return page.renderGeneratedPage();
}

test('Pattern A displays the structural examples, nested navigation, cards and action controls', async t => {
  const input = read(path.join(ROOT,'examples/settings/page-input.json'));
  Object.assign(input,blocks['titlebar-action-overflow'].example);
  input.groups[0] = blocks['primary-navigation-sidebar'].example;
  input.interactions[0].triggers = ['home'];
  input.groups[0].children.push(blocks['collapsible-navigation-group'].example);
  input.groups.push({id:'cards',region:'main-content',purpose:'查看安排',children:[
    blocks.card.example, ...Object.entries(blocks.card.examples).map(([id,options]) => ({id,block:'card',options})),
    blocks['icon-button-group'].example,
  ]});
  for (const variant of ['underline-text','underline-people']) {
    input.groups[1].children.push({id:variant,use:'input',options:{variant},behavior:'toggle-status'});
    input.interactions[1].triggers.push(variant);
  }
  for (const use of ['icon-text-dropdown','split-dropdown','toolbar-icon-action','toolbar-icon-text-action']) {
    input.groups[1].children.push({id:use,use,options:{label:'操作',icon:'action/settings'},behavior:'toggle-status'});
    input.interactions[1].triggers.push(use);
  }
  const html = await render(t,input);
  for (const id of ['titlebar-action-overflow','icon-button-group','collapsible-navigation-group']) assert.ok(html.includes('data-block="'+id+'"'),id);
  for (const type of ['mail','schedule','checkbox']) assert.ok(html.includes('data-card-type="'+type+'"'),type);
  assert.match(html,/data-variant="underline"/);
  assert.match(html,/data-variant="tag-entry"/);
  assert.match(html,/data-dropdown-mode="icon-text"/);
  assert.match(html,/data-mode="split-dropdown"/);
  assert.match(html,/data-action="toggle"/);
});

test('Pattern B keeps navigation groups in the scroll slot and renders filled mail groups', async t => {
  const input = read(path.join(ROOT,'examples/records/page-input.json'));
  input.navigationMode = 'two-level';
  input.groups.push({id:'mail-folders',region:'primary-navigation',purpose:'查看文件夹',children:[blocks['collapsible-navigation-group'].example]});
  input.groups[1].children.push(blocks['grouped-mail-list'].example);
  const html = await render(t,input);
  assert.match(html,/data-pattern-slot="secondary-navigation-content"[^>]*><div data-composition-id="mail-folders"/);
  assert.match(html,/data-block="collapsible-navigation-group"/);
  assert.match(html,/data-block="grouped-mail-list"[\s\S]*data-variant="filled"/);
});

test('component exports and compatibility entries point to installed implementations', () => {
  const root = path.join(ROOT,'packages/components-html');
  const {exports} = read(path.join(root,'package.json'));
  for (const [id, file] of Object.entries(exports)) {
    assert.ok(fs.existsSync(path.join(root,file)), id+' points to missing '+file);
  }
  const {modules} = read(path.join(ROOT,'references/components/compatibility-modules.json'));
  const index = read(path.join(ROOT,'references/index/generated/component-index.json'));
  assert.deepEqual(index.compatibilityModules, modules);
  for (const {id,sourcePath} of modules) {
    assert.equal(path.resolve(root,exports['./'+id]), path.resolve(ROOT,sourcePath));
    assert.throws(() => select(id), /UNKNOWN_PUBLIC_ID/);
  }
});

test('workflow completion commands and package scripts resolve to installed tools', async () => {
  const {workflowCommands, workflowPolicy} = await import('../scripts/workflow-policy.mjs');
  const {workflows} = read(path.join(ROOT,'skill-profile.json'));
  const commands = Object.values(read(path.join(ROOT,'package.json')).scripts);
  for (const id of workflows) {
    const policy = workflowPolicy(ROOT,id);
    const result = workflowCommands(policy,'validation',{},null,{});
    commands.push(...Object.values(result).flat());
  }
  for (const command of commands) {
    for (const [file] of command.matchAll(/scripts\/[\w-]+\.mjs/g)) {
      assert.ok(fs.existsSync(path.join(ROOT,file)),command);
    }
  }
});
