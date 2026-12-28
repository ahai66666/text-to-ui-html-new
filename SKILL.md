---
name: text-to-ui-html-new
description: >
  生成、修改和还原鸿蒙 HarmonyOS PC 桌面端 HTML 交互原型。适用于根据自然语言、PRD、截图、设计稿或已有 Demo 制作工作台、控制台、管理后台、设置页、邮箱、客服工作台、设备管理、数据看板、两栏或三栏布局等页面；使用内置受控组件、Block 和 Pattern，输出可直接双击打开、无需服务器的离线 HTML 项目。Use for HarmonyOS desktop HTML prototypes, dashboards, settings pages, admin panels, mockups from PRD or screenshots, and standalone offline HTML demos.
---

# Text to UI HTML New

独立技能；不修改或依赖旧 text-to-ui-html 安装。`RULES_ROOT` 是本 Skill 目录，`PROJECT_DIR` 是独立页面目录。

## 硬性交付约束（本地与 Codex 网页版通用）

- **严禁输出单文件手写 HTML**：不得把页面 HTML/CSS/JS 揉进单个 `index.html` 交差；必须走本 Skill 的多文件工程结构与 `page.mjs build` 打包离线入口 `index.<project-name>.html`。
- **先定位真实脚本路径**：在云端沙箱不确定 `RULES_ROOT` 时，先查找 `scripts/page.mjs` 获取真实绝对路径，不要因路径报错而绕开脚本手写 HTML。
- **云端/无网沙箱直接离线图标**：`fetch-icons.mjs` 在无外网沙箱加 `--offline`（或设置 `TUI_OFFLINE_ICONS=1`），不要因联网超时放弃脚手架；新增图标优先 **HarmonyOS Symbol**（`https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/`），未找到再用 **Lucide** 兜底。
- **交付底线（供前端研发直接二开）**：工程必须包含 `page-input.json`、`src/pages/`、`src/api/mock/`、`public/library/` 和 `index.<project-name>.html`，且通过 `page.mjs check`；**禁止在业务目录复制第二份公共组件副本（如 `src/skill/`）**，UI 与 Mock 数据分离，代码保持正常缩进与可读性（禁止压缩式单行多语句）。

## 选择执行方式

单一明确修改走下方短流程。复杂页面或预计跨会话时，先读 [分步执行与接续](references/stepwise-workflow.md)：先定需求、Pattern 和公共数据/事件接口，再生成能打开的最小页面；随后按业务模块逐个完成输入、生成和必要修正，最后串联。使用 work-plan.mjs 保存项目进度，恢复时只读当前步骤的材料。已有计划先 resume，不从头分析。

## 最短流程

1. **主路径**：读 [消费输入](references/consumer-input.md)，确认用户任务与必要业务事实（修改本技能生成的页面时直接沿用原 `page-input.json`）。
   - **特殊场景按需读取**：规范化外部 Demo 读 [Demo 保留](references/consumer-normalize.md)｜按截图/设计稿还原读 [截图还原](references/reference-reconstruction.md)｜按 PRD 生成读 [PRD 映射](references/prd-to-page.md)｜涉及过渡或折叠动效读 [动效规范](references/motion-rules.md)。
2. **按需选型**（先查 [组件/Block/Pattern 用途索引](references/components_index.md)，只读本页涉及条目，已有答案即停，不遍历全量契约）：沿 Workflow → Task → Pattern 路由，用 `discover-page.mjs --task "<任务>"` 获取当前 Pattern 的用途、窗格、槽位和滚动归属；需要复用组合时，从 `blockCandidates` 选匹配条目加 `--block <ID>` 读取；涉及二级页面加 `--interaction secondary-page`。组件用 `consumer.mjs find "<用途>" --pattern <ID> --region <窗格>` 查候选，再 `describe <ID> --context <场景>` 读取单条公开接口。
3. 新项目按 [构建与交付](references/offline-delivery.md) 初始化到目标输出目录（`<output-root>`，不是字面文件夹名）。已有项目沿用原目录。页面结构写入 `page-input.json`，按 [源码、Mock 与中英文](references/consumer-input.md#源码mock-与中英文) 编写实际需要的业务模块。
4. 页面首次使用图标或图标引用变化时，按 [图标选择](references/icon-selection.md) 执行 `fetch-icons.mjs --dir "<PROJECT_DIR>"`（**内网自动拉取 IconPlus 双主题 SVG 并增量缓存，外网或未命中自动回退内置 Lucide SVG 并正常返回 OK，无需重试**；纯离线可加 `--offline`）。然后运行 `node "<RULES_ROOT>/scripts/page.mjs" build --project "<PROJECT_DIR>"`。局部修改加 `--revision` 继承布局。
5. 交付前可运行 `page.mjs check --project "<PROJECT_DIR>"` 校验数据层、词典与渲染，再双击 build 返回的 `htmlPath`（新项目入口按目录名命名为 `index.<project-name>.html`，如 `coremail` → `index.coremail.html`，运行文件在 `public/library/`）。导出干净交付目录用 `page.mjs package --project "<PROJECT_DIR>"`。

### 命令速查

```sh
node "<RULES_ROOT>/scripts/discover-page.mjs" --task "<任务>"
node "<RULES_ROOT>/scripts/consumer.mjs" find "<用途>" --pattern <ID> --region <窗格>
node "<RULES_ROOT>/scripts/consumer.mjs" describe <ID> --context <场景>
node "<RULES_ROOT>/scripts/page.mjs" init --artifact-folder "<output-root>" --name <slug>
node "<RULES_ROOT>/scripts/fetch-icons.mjs" --dir "<PROJECT_DIR>" --offline && node "<RULES_ROOT>/scripts/page.mjs" build --project "<PROJECT_DIR>" && node "<RULES_ROOT>/scripts/page.mjs" check --project "<PROJECT_DIR>"
```

Skill 内置离线组件展台 `preview/index.text.html`（双击即可浏览组件、Pattern 与示例，无需起服务）；维护资产后运行 `node "<RULES_ROOT>/scripts/rebuild-skill.mjs"` 一键重建索引与展台。

## 能力缺口与正式入口

消费接口不足时先查组合；需要状态、事件或动态内容时，读 [业务扩展](references/business-extension.md)，用 business-module.mjs 在现有分组内扩展。不能因编译受限而另写整页 HTML。真实 AI 服务与离线演示需明确区分。

生成后用 `page.mjs entry --project "<PROJECT_DIR>"` 获取唯一正式预览入口和状态；源码入口与交付入口可以并存，不形成两套业务实现。已有手写 HTML 保留作参考并迁回业务模块，不自动删除。

## 按需上下文

Pattern B 的当前对象级操作用 `detailActions`，列表搜索用 `secondary-list-search`。程序负责标题分段、滚动与窗口控件。局部修改只查询受影响组件；完整 resolve-context 留给脚本。

组件接口按 ID＋context 读取一次；同一调用重复 ID 自动去重。长任务可加 `--write-state "<PROJECT_DIR>/.text-to-ui/query-state.json"` 保存已读版本，下次 describe 带 `--since` 和同一路径的 `--write-state`，只返回变化接口。仅在当前对话或交接中仍保留已读接口时复用状态文件；新会话若无交接，不带 --since。完整契约及实现依赖变化会使接口缓存失效。

## 边界

Task 限定可选 Pattern；非默认布局需 patternReason。Pattern 管窗格、标题和滚动，组件管内部外观，组合管槽位内排列。只用公开参数，不覆盖固定参数、内部 class 或标准 CSS。

已有组件优先；缺口先记录查询与候选。复杂模块读 [消费输入](references/consumer-input.md) 的业务模块部分。模型不修改 generated-*、components/、.text-to-ui/compiled 或 styles/page-composition.css；特殊样式使用 businessCss。

生成输出不代表业务、浏览器或视觉全部通过；沿用现有必要检查，不追加审查流程。无执行工具时只交输入并标记待生成。远程后端不属于离线原型能力。

普通任务不读 references/routes/ 的低层文件，不混写 Blueprint/bindings；低层模式只用于 consumer-input.md 指明的复杂输入。特殊能力才用 `consumer.mjs describe <id> --full`；维护与分发只读维护项目的 maintenance/README.md。
