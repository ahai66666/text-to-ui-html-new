---
name: text-to-ui-html-new
description: Generate or revise HarmonyOS PC HTML prototypes with controlled component interfaces and canonical Patterns. Use compact page inputs and generate projects that open directly through their root index.coremail.html without a server or Vite.
---

# Text to UI HTML New

独立技能；不修改或依赖旧 text-to-ui-html 安装。RULES_ROOT 是本目录，PROJECT_DIR 是独立页面目录。

## 选择执行方式

- 局部改文案、组件参数或业务状态：沿用已有页面输入，只查询受影响的组件，使用 `generate --revision`。版式改变时重新发现 Pattern。
- 新页或页面结构调整：先发现 Task 和 Pattern，再按 [页面设计](references/consumer-page-design.md) 决定信息层级和布局，随后查询组件。
- 涉及多个业务模块的联动、密集内容或预计跨会话时，再读 [分步执行与接续](references/stepwise-workflow.md)。在现有 `page-input.json` 用 `design` 与 `states` 记录设计决策。已有计划先 resume。

## 生成流程

1. 读 [消费输入](references/consumer-input.md)，确认用户任务与必要业务事实。规范化外部 Demo 时先读 [Demo 保留](references/consumer-normalize.md)。
2. 按 Workflow → Task → Pattern 发现规则。Workflow 确定怎么做，Task 确定主要业务任务，Pattern 决定主页面布局。新页用 `discover-page.mjs --task "<任务>"`，Demo 规范化附加 `--workflow-route normalize-demo`；局部修改用已有项目的 Task 和 Pattern。发现结果提供当前 Pattern 的分段、槽位和滚动归属。新页或结构调整先确定区域职责、内容优先级和实际栏宽下的组合，再用 `consumer.mjs find "<用途>" --pattern <ID> --region <窗格>` 及 `describe <精确ID...> --context <语义>` 查询当前所需控件。有多个场景时选 context，精确能力别名可自动确定场景。
   涉及进入二级页面时，用同一发现命令加 `--interaction secondary-page`，读取第三级的二级页面组合规则和共享设计系统入口，保留主页面的 Pattern。
   发现结果含 `blockCandidates` 时，按页面实际需求用同一发现命令加 `--block <ID>` 提取一个组合规范。Task 与 Pattern 共同限定候选；局部修改沿用原组合。
3. 新项目按 [本地构建与预览](references/offline-delivery.md) 初始化到产物目录，已有项目沿用原目录。将设计和组件选择写入 `page-input.json`。业务源码、Mock 和按需中英文资源采用 [消费输入的项目约定](references/consumer-input.md#项目代码mock-与中英文)。
4. 运行 `node "<RULES_ROOT>/scripts/page.mjs" build --project "<PROJECT_DIR>"`。
5. 用 `page.mjs entry` 确认正式入口并双击打开。新项目入口为 `index.coremail.html`。按 [离线预览检查](references/consumer-preview-check.md) 核对画面和关键操作。直接交付项目文件夹，预览与源码在同一目录。

需要另外分享时，可按 [离线交付](references/offline-delivery.md) 导出单文件或独立文件夹。

## 能力缺口与正式入口

消费接口不足时先查组合；需要状态、事件或动态内容时，读 [业务扩展](references/business-extension.md)，用 business-module.mjs 在现有分组内扩展。不能因编译受限而另写整页 HTML。真实 AI 服务与离线演示需明确区分。

生成后用 `page.mjs entry --project "<PROJECT_DIR>"` 获取当前正式预览入口和状态。已有手写 HTML 保留作参考并迁回业务模块，不自动删除。

## 按需上下文

Pattern B 的当前对象级操作用 `detailActions`，列表搜索用 `secondary-list-search`。程序负责标题分段、滚动与窗口控件。局部修改只查询受影响组件；完整 resolve-context 留给脚本。

组件接口按 ID＋context 读取一次；同一调用重复 ID 自动去重。长任务可加 `--write-state "<PROJECT_DIR>/.text-to-ui/query-state.json"` 保存已读版本，下次 describe 带 `--since` 和同一路径的 `--write-state`，只返回变化接口。仅在当前对话或交接中仍保留已读接口时复用状态文件；新会话若无交接，不带 --since。完整契约及实现依赖变化会使接口缓存失效。

## 边界

Task 限定可选 Pattern；非默认布局需 patternReason。Pattern 管窗格、标题和滚动，组件管内部外观，组合管槽位内排列。只用公开参数，不覆盖固定参数、内部 class 或标准 CSS。

已有组件优先；缺口先记录查询与候选。复杂模块读 [消费输入](references/consumer-input.md) 的业务模块部分。模型不修改 generated-*、components/、.text-to-ui/compiled 或 styles/page-composition.css；特殊样式使用 businessCss。

分别记录离线生成、浏览器交互和视觉检查结果。无执行工具时交付输入并标记待生成。离线原型使用本地数据。

普通任务不读 references/routes/ 的低层文件，不混写 Blueprint/bindings；低层模式只用于 consumer-input.md 指明的复杂输入。特殊能力才用 `consumer.mjs describe <id> --full`；维护与分发只读维护项目的 maintenance/README.md。
