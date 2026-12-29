---
name: text-to-ui-html-new
description: >
  生成、修改和还原鸿蒙 HarmonyOS PC 桌面端 HTML 交互原型。适用于根据自然语言、PRD、截图、设计稿或已有 Demo 制作工作台、控制台、管理后台、设置页、邮箱、客服工作台、设备管理、数据看板、两栏或三栏布局等页面；使用内置受控组件、Block 和 Pattern，输出可直接双击打开、无需服务器的离线 HTML 项目。Use for HarmonyOS desktop HTML prototypes, dashboards, settings pages, admin panels, mockups from PRD or screenshots, and standalone offline HTML demos.
---

# Text to UI HTML New

在当前 Skill 根目录运行命令。路径不明时先定位本包的 `scripts/page.mjs`。项目放在独立目录，沿用现有的 `page-input.json`、源码与已确认交互。不要依赖旧版安装。

## 按任务取用

- 局部修改只看受影响的输入、业务模块和组件接口，构建加 `--revision` 继承布局。已有计划先用 `work-plan.mjs` 恢复。
- 新页面按 Workflow → Task → Pattern 选布局。复杂或跨会话任务按[分步工作流](references/stepwise-workflow.md)确认需求、共享数据和事件，先生成最小可打开页面，再逐模块完成。
- 按来源选读[外部 Demo](references/consumer-normalize.md)、[截图还原](references/reference-reconstruction.md)、[PRD](references/prd-to-page.md)或[动效](references/motion-rules.md)。

## 查询

```sh
node scripts/discover-page.mjs --task "<任务>"
node scripts/consumer.mjs find "<用途>" --task "<任务>" --pattern <ID> --region <窗格>
node scripts/discover-page.mjs --task "<任务>" --block <ID> --block-only
node scripts/consumer.mjs describe <组件或能力别名> --context <场景>
```

只执行需要的查询。用返回的窗格和槽位，二级页面加 `--interaction secondary-page`。替换默认布局须在允许范围内提供 `--pattern` 与 `--pattern-reason`，后续 Block 查询保留相同参数。按 `placement` 使用示例。两栏主区和三栏详情操作用 `detailActions`，列表搜索用 `secondary-list-search`。无场景时省略 `--context`。

已知接口即可停止。按需查[用途索引](references/components_index.md)或 `describe --full`，无需遍历契约、生成索引和低层路由。长任务可用 `--write-state <文件>` 记录接口版本，仍有已读上下文时再配合 `--since <同一文件>`。

## 生成和交付

```sh
node scripts/page.mjs init --artifact-folder "<output-root>" --name <slug>
node scripts/page.mjs add-page --project "<PROJECT_DIR>" --page <page-id> --label "<页面名>"
node scripts/page.mjs add-custom-asset --project "<PROJECT_DIR>" --id <asset-id> --name "<资产名>" --reason "<缺口原因>"
node scripts/fetch-icons.mjs --dir "<PROJECT_DIR>" --offline
node scripts/page.mjs build --project "<PROJECT_DIR>"
node scripts/page.mjs check --project "<PROJECT_DIR>"
node scripts/page.mjs entry --project "<PROJECT_DIR>"
```

1. 仅新项目执行 init；新增独立子页可用 `add-page`。按[消费输入](references/consumer-input.md)的相关章节写入业务事实、页面结构、交互和双语需求。UI 放在 `src/pages/<page-id>/`，Mock 放在 `src/api/mock/`，源码遵守[输出规范](references/html-output-rules.md)与[多人多页协作规范](references/multi-page-collaboration.md)（按页作用域 CSS、`mount/unmount` 生命周期、禁止跨页直连与组件副本）。
2. 图标首次使用或变更时按[图标选择](references/icon-selection.md)更新。优先 HarmonyOS Symbol，缺失时用 Lucide。联网可去掉 `--offline`，无网可设 `TUI_OFFLINE_ICONS=1`。
3. 只用公开参数。Pattern 管窗格、标题、滚动和窗口控件。禁止覆盖内部样式、固定参数和生成文件，禁止复制第二份组件库（官方 Block 可直接从 `@text-to-ui/components-html/blocks/<id>` 导入）。缺口先查组合；确需新增特殊设计资产时按[特殊设计资产规范](references/custom-asset-workflow.md)用 `add-custom-asset` 登记并打 `data-custom-asset` 标签（离线页按 `Alt+Shift+A` / `Ctrl+Shift+A` 一键透视，用 `audit-custom-assets.mjs` 跨项目盘点），再用[业务模块](references/business-extension.md)处理动态内容、状态和事件，布局用 `businessCss`。
4. build 和 check 通过后按[离线交付](references/offline-delivery.md)交付完整工程，包含输入、源码、`public/library/` 和 `htmlPath` 指向的 `index.<项目名>.html`。用 entry 确认正式入口，干净导出用 package。禁止手写单文件替代工程。保留原手写参考文件。
5. 区分构建、浏览器交互、视觉检查与真实后端能力。没有执行工具时只交输入并标明待生成。

完整安装可双击 `preview/index.text.html`，精简版可选装展台。仅维护源使用 `maintenance/README.md` 和 `node scripts/rebuild-skill.mjs`。
