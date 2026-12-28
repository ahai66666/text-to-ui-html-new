# 组件图标选择与外部资源边界

## 当前资源

Skill 仅内置组件需要的图标：assets/icons/icon-aliases.json 中的语义别名、packages/components-html/src/icon-map.js 与 component-icons.svg 中的预编译几何，以及组件引用的少量本地 SVG。

assets/icons/components/checkbox-check.svg 是从旧目录迁移的组件素材，保持原始 SVG 几何。窗口控制 SVG 在 assets/icons/titlebar/；assets/icons/status/ 的状态 SVG 仍由 tokens.icon.json 引用。两者保留。

HarmonyOS Symbol 全量/子集目录、字体、名称映射、导出工具和全量预览已移出 Skill。不要从 Skill 中查找或加载 Symbol 库，也不要假定本机装有 HM Symbol 字体。

## 选择顺序

1. 优先采用用户明确提供的精确 SVG。
2. 复用现有组件的已批准语义别名和原始几何。
3. 需要新增或查找图标时，**优先使用鸿蒙官方图标库 HarmonyOS Symbol**（`https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/`；内网可达时同步由 `scripts/fetch-icons.mjs` 拉取对应 IconPlus 双主题 SVG 并增量缓存到 `src/assets/icons/harmonyos/`）。
4. 若在 HarmonyOS Symbol 中未找到对应图标（或纯离线/外网不可达时），回退使用 **Lucide 图标库** 兜底（维持 24×24 画板、1.5px 描边的线性风格）。
5. 无法解析时报告缺失或显式 fallback；不得把近似图形说成原图。

旧名称如 close、disclosure-down、window-minimize 通过运行时兼容表解析。新增别名与预编译定义必须一起维护；仅导出一个 SVG 或只改 alias JSON，不代表组件工厂已经支持新图标。

## 图标获取逻辑（内网 IconPlus，外网 Lucide）

沿用与 `gts-ep-coder` 一致的双源策略：**页面输入和源码照常声明标准语义别名（如 `action/reply`、`field/search`），默认内置 Lucide SVG；内网可达时自动切换为 IconPlus 双主题 SVG，外网或未命中自动回退 Lucide**。

页面首次使用图标或图标引用集合变化时，在 `page.mjs build` 前执行（引用未变时可沿用已有结果）：

```sh
node scripts/fetch-icons.mjs --dir "<工程目录>" [--base-url <url>] [--timeout <ms>] [--offline]
```

- **默认地址与超时**：默认探测 `https://octo.hdesign.huawei.com`（配置探测 5s，搜索与深浅 SVG 请求各默认 10s，可通过 `--base-url` / `--timeout` 覆盖；纯离线环境可加 `--offline` 或 `TUI_OFFLINE_ICONS=1` 直接跳过探测）。
- **增量缓存**：已落盘 `.light.svg` + `.dark.svg` 双文件的别名直接跳过网络请求（计入 `CACHED`），已确认图标不会被后续轮次覆盖；仅检索新出现的别名。
- **内网命中（IconPlus）**：通过 `getConfig → getIconInfo → getIcon×2` 并行拉取浅/深双主题 SVG 写入 `src/assets/icons/harmonyos/`，优先英文名精确匹配，其次最高分候选；深色缺失时复用浅色写出双文件。`build` 时打包进离线预览，按 `[data-theme="dark"]` 纯 CSS 切换深浅。
- **外网 / 未命中（Lucide 回退）**：IconPlus 不可达时脚本输出 `RESULT: OK`、`RESOLVED: <cached>, MISSED: <n>`、`FALLBACK: lucide` 并正常退出（不是 FAIL），全部未命中图标保持内置 Lucide 预编译 SVG 原样；窗口控制与用户提供的原图继续使用各自资源。
- **无图标页面**：直接 `build` 即可；手动运行也会正常输出 `RESOLVED: 0, MISSED: 0, CACHED: 0`。

## 调用边界

普通动态页面通过组件的 icon/options/slots 引用现有图标，组件运行时使用已打包的 SVG 几何，无需读取外部库或图标字体。

维护环境如需新增或审计 Lucide 图标，请直接在维护仓更新 `assets/icons/icon-aliases.json` 与 `packages/components-html/src/icon-map.js`，并运行 `node scripts/audit-icons.mjs` 核对；`node_modules` 不随 Skill 包分发。

用于捕获的导出/展开步骤应操作单独捕获副本。项目入口继续是动态空宿主，不把整页图标精灵或组件 DOM 内联到可编辑宿主。

## 样式与几何

- 标准 SVG 画板为 24 × 24，显示尺寸为 16、20、24px。
- Lucide 在 24px 源画板上使用 1.5px 描边；整体等比缩放后，16/20/24px 的有效描边分别为 1/1.25/1.5px。不要只缩小外框或单独修改路径。
- 颜色继承 currentColor 和组件状态 Token；禁用态继承组件整体透明度。
- 图标的可见矢量与方形热区分开，均按组件契约居中，禁止裁切。
- 窗口控制使用用户提供的原始 SVG；不要用其他库中近似图标替换。
- 非图标 SVG 标明 data-svg-role 为 logo、illustration、chart 或 decoration。真正的手工 fallback 必须显式标记并记录原因。

## 外部设计工具导出

如需对接外部设计工具，沿用同一动态页面的真实 SVG 图标与状态，不使用 HM Symbol/icon_font 字体节点；导入后需人工回读外框与矢量边界。

## 当前别名示例

~~~text
action/reply     -> lucide/reply
field/search     -> lucide/search
field/date       -> lucide/calendar-days
field/time       -> lucide/clock-3
status/info      -> lucide/info
choice/check     -> assets/icons/components/checkbox-check.svg
window/close     -> assets/icons/titlebar/window-close.svg
~~~

具体值以 alias JSON 与运行时定义为准；不从说明示例创建第二套映射。
