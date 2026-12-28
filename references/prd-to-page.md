# PRD 到页面映射

按 PRD 生成页面时，先做需求与资产的逐条对照，再写 `page-input.json` 与业务模块：

1. 提炼顶层业务事实：`user`、`workObject`、`primaryJob`、`entities`、`successCriteria`、`recoveryPaths`，全部来自 PRD，不凭空编造字段。
2. 建立精简映射表（`需求编号 | 所属窗格/分组 | 选用资产 ID | 验收标准`），确认所有必需功能均有对应组件或声明的业务模块。
3. 未在 PRD 提及的功能不擅自追加；PRD 存在缺失或歧义时记录在 `unresolved`（长任务）或回复中明确提示。
4. 涉及 `[specimen-only]` 组件（仅输出固定示例）或跨模块联动时，提前规划 `business-module.mjs` 扩展，避免先写假节点再返工。
5. 构建后按映射表逐条操作离线 `index.<project-name>.html` 验证，未验证的交互不得标记为通过。
