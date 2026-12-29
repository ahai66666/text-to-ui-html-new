# 特殊设计资产规范（缺口登记 · 透视评审 · 沉淀回收）

当设计师在业务页面中遇到现有标准组件和官方 Block 无法满足的界面模块时，不要把自定义 UI 混写在普通页面代码里，而是按本规范建为**特殊设计资产**，让评审一眼可见、后续一键回收到 Skill。

## 1. 先查后造：用脚手架建立特殊资产

先用 `consumer.mjs find` 确认标准组件和官方 Block 确实没有，再运行：

```sh
node scripts/page.mjs add-custom-asset \
  --project "<PROJECT_DIR>" \
  --id smart-search-summary \
  --name "智慧搜索摘要卡" \
  --category block-candidate \
  --reason "现有 card 不支持 AI 折叠摘要与命中词条高亮" \
  --query "搜索摘要卡片" \
  --based-on card,status-tag,button
```

脚本会在 `src/custom-assets/<asset-id>/` 下自动创建 3 个文件：
- `meta.json`：登记名称、分类（`block-candidate` 候选沉淀 / `variant-gap` 变体缺口 / `business-only` 业务特例）、缺口原因、已检索的官方候选与复用底座。
- `index.js`：导出 `customAssetMeta` 与 `customAssetAttrs()`，确保根节点带上 `data-custom-asset`、`data-asset-name`、`data-asset-category`、`data-asset-reason`。
- `styles.css`：作用域限定在 `[data-custom-asset="<asset-id>"]`，只使用设计系统 CSS Token。

## 2. 实现底线（方便以后直接收进 Skill）

1. **视觉底线**：颜色、字号、圆角、间距全部使用设计系统 CSS Token，不写硬编码值。
2. **底座底线**：内部按钮、输入框、复选框、状态标签、图标继续调用 `@text-to-ui/components-html` 与官方 Block，不重造基础控件。
3. **显式打标底线**：特殊资产渲染出来的根节点必须带 `data-custom-asset="<asset-id>"`（或直接调用脚手架生成的 `customAssetAttrs()`），`page.mjs check` 会自动检查。

## 3. 评审一键透视（离线 HTML 内置）

每个由本 Skill 生成的离线 HTML 默认 **100% 纯净演示**，不显示任何标注线。评审时按以下任意方式切换「设计资产透视」：

- 快捷键：**`Alt+Shift+A`** 或 **`Ctrl+Shift+A`**（按 **`Esc`** 关闭）
- URL 参数：在打开的页面地址后追加 **`?inspect=assets`**

开启后，页面所有特殊设计资产自动亮起橙色虚线框与名称角标，右下角浮出统计与定位清单（支持点击定位，并可勾选同时标出绿色官方组件/Block 框）。

## 4. 跨项目盘点与回收转正

Skill 维护者可随时扫描一个或多个项目，一键生成特殊资产汇总清单：

```sh
node scripts/audit-custom-assets.mjs --projects "<项目1>,<项目2>" --out custom-assets-report.md
```

清单按“出现项目数”和“候选沉淀优先级”自动排序。当你把某个特殊资产吸收进 Skill 官方组件或 Block 后，旧项目更新 Skill 再跑 `page.mjs check` 时会自动收到 `ASSET_PROMOTED` 迁移提醒。
