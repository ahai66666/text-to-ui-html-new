# 组件、Block 与 Pattern 用途索引（按需读取）

- **按需读取原则**：先定 Pattern（页面骨架），再选 Block（窗格组合），最后按需补组件。只查询并读取本页实际用到的条目；已有答案即停，**不要全量遍历契约或参考库**。
- **职责分工**：Pattern 管窗格顺序、栏宽、Titlebar 分段与滚动归属；Block 管窗格内的组合排列；组件管单个控件外观与公开接口。
- **标记说明**：`★` = 高频资产。全部 49 个组件均支持动态参数（不传参时默认保留规范示例）。

---

## 1. Pattern 按用途选型（4）

执行 `node scripts/discover-page.mjs --task "<任务>"` 按需获取当前 Pattern 的窗格、槽位与滚动归属；涉及二级页面时追加 `--interaction secondary-page`。

| 用途 / 页面场景 | Pattern ID | 窗格与布局职责 |
| --- | --- | --- |
| ★ 左侧导航切换右侧内容（设置、控制台、概览、表单） | `pattern-a-two-pane` | 左栏 `primary-navigation` + 右栏 `main-content` |
| ★ 同屏浏览目录、对象列表与详情（邮件、工单、设备/记录列表） | `pattern-b-three-pane` | 左栏 `primary-navigation` + 中栏 `secondary-list` + 右栏 `main-detail` |
| 带顶部工具栏的编辑或操作工作区（文件管理、编辑器、素材管理） | `pattern-c-tool-workspace` | 左栏 `primary-navigation` + `tool-workspace`（含工具栏槽位） |
| 核心内容旁按需开合属性检查器 | `pattern-d-inspector` | 主工作区 + 独立开合的右侧检查器（需填 `patternBase`） |

---

## 2. Block 按用途选型（6）

从 `discover-page.mjs` 返回的 `blockCandidates` 选中匹配条目后，追加 `--block <ID>` **只读取该项契约**。

| 用途 | Block ID | 适用范围与说明 |
| --- | --- | --- |
| ★ 左侧导航（一级及延续一级布局的二级页面） | `primary-navigation-sidebar` | 顶部 `titlebar` `brand` 预设 + `40×40` 收起/展开按钮（收起 `64px`、`icon-secondary-brand` 主操作、竖向一级导航）；新建按钮有/无变体；可选 `Calendar/Small` 日历区（`showCalendar`）；单菜单 / `collapsible-navigation-group`（`groups`，支持 `sidebar` 或 `checkbox` 卡片） |
| ★ 对象卡片容器（邮件 / 复选 / 日程 / 列表卡片） | `card` | 内置：`mail` 邮件卡片（92px 基准）、`checkbox` 复选卡片（40px、内边距 `8px`、复选框盒 `20×20`、省略号截断、hover 浅灰底+小尺寸删除按钮）、`schedule` 日程卡片（圆角 `4px`、顶对齐、标题 `subtitle-m` + 地址/发起人 `body-m` 60% 透明度、4 状态 × 8 色循环 = 32 张、月视图 `view="month"` 固定 `32px` 横排）、`list-card-group` 列表卡片（白底、内边距 `4px`、圆角 `12px`、项间 `0.5px` `--color-neutral-dark-10` 分割线、末项无分割线、支持无标题与 `body-m` 带标题 8px 间距）；画廊同时展示 `attachment` 附件卡片 |
| ★ 按时间/状态/类别分组展开并选中对象 | `grouped-mail-list` | Pattern B 中栏列表，组合 `accordion` 分组头 + `card`（邮件卡片）变体 |
| ★ 左侧带标题的可折叠导航分组 | `collapsible-navigation-group` | `collapsible` 标题 + 组内 `sidebar` 项或 `card`（`checkbox` 复选卡片，`itemType: "checkbox"`）；支持 `collapsed` 折叠态（40×40 灰色头像切换 + `sidebar` 折叠变体）；内部 grid `minmax(0, 1fr)` 填充父级不裁切 |
| ★ 并排纯图标 Ghost 快捷操作组（2 / 3 / 4 个） | `icon-button-group` | 复用标准 `button`（`mode="icon"`、`variant="ghost"`），支持 `40×40` / `28×28` 与 `count` 切换 |
| ★ 标题栏内容（溢出操作组 / 左侧标题 + 窗口三键） | `titlebar-action-overflow` | `Titlebar` 在 M / L / XL **两栏与三栏布局**右侧段（`final-pane`）均可直接引用；支持溢出操作组（无溢出自动隐藏「更多」、距窗口控件最小 `80px`）与「左侧 `--type-title-s` 一级文本色标题 + 右侧窗口三键（放大全屏无圆角）」两种场景 |

---

## 3. 按需求选组件（速查）

| 需求 | 选用组件 / 能力 | 说明 |
| --- | --- | --- |
| 页面或区域主操作（保存、新建、提交） | `button` (`page-primary-action`) | 每组最多一个主要按钮，走 Pattern 主操作槽位 |
| 工具栏单个动作（纯图标 / 图标+文字） | `toolbar-icon-action` / `toolbar-icon-text-action` | 能力别名自动绑定 `toolbar-action` 场景 |
| Pattern B 当前对象操作（删除、回复、转发） | 顶层 `detailActions` | 编译器自动放进右侧 Titlebar 并管理溢出「更多」 |
| 左侧一级/二级导航 | `primary-navigation-item` / `sidebar` | 两级导航用 `navigationMode: "two-level"` |
| 搜索 / 范围搜索 / 高级搜索 | `search` | 列表顶部用 `secondary-list-search`，正文按需选标准/范围/高级场景 |
| 列出可选记录与摘要行 | `list-card` (`repeated-list-row`) | 保持选中态与详情数据同步 |
| 表单标签 + 控件 + 校验错误 / 只读表单 | `form-field` (`form-field`) | 保持标签与错误就近展示；横向标题配底线输入框聚焦时标题切换为一级文本色；新增 `readonly` / `control: "readonly"` 只读表单（左标题二级文本色、右文本一级文本色、间距 `24px`、项间上下间距 `12px`） |
| 联系人收件人联想 / 底线表单输入 | `input` (`underline-people` / `underline-text`) + `dropdown-menu` (`variant: "contact"`) | 默认 `48px` 高；聚焦右侧出现 `40×40` `icon-ghost` 通讯录按钮；联系人菜单 `320px` 固定宽、`40×40` 首字母头像、两行部门/邮箱、底部固定操作 |
| 侧栏日历 / 复选日历清单 / 日程视图卡片 | `calendar` (`size: "small"`) + `card` (`checkbox` / `schedule`) | 小日历 `24×24` 热区与 `3×3` 有日程标记点；日程卡片顶对齐、4 状态 8 色 |
| 图标+文字点击直开下拉菜单（非分裂） | `button` (`mode: "icon-text-dropdown"`) | 统一热区无竖向分割线，支持 `secondary` / `secondary-neutral` / `ghost` |
| 大尺寸新建/设置模态弹窗 | `semi-modal` (`size: "xl"`) | 宽度 `1110px`，可内嵌两栏/三栏 `Titlebar` |
| 持续提示 / 即时轻提示 / 确认弹窗 | `alert` / `snackbar` / `alert-dialog` | 均支持动态参数；需要复杂异步状态/接口联动时配合业务模块 |

---

## 4. 高频组件使用要点（只读本页所用条目）

确定组件后，运行 `node scripts/consumer.mjs describe <ID> --context <场景>` 获取精确公开参数与示例；已有答案即停，不重复读取。

| 组件 | 使用要点与“不要”边界 | 按需查询命令 |
| --- | --- | --- |
| ★ `button` | 区分 `page-primary-action`、`toolbar-action`、`titlebar-main-detail-actions`、`destructive-action` 四个场景；不要手写原生 `<button>` 替代标准按钮，不要覆盖固定参数。 | `consumer.mjs describe button --context page-primary-action` |
| ★ `sidebar` | 平铺导航用 `items`，可折叠分组配 `collapsible-navigation-group`；不要在 `primary-navigation` 外壳里强塞业务详情内容。 | `consumer.mjs describe sidebar --context secondary-navigation` |
| ★ `search` | 5 种场景：`secondary-list-search`、`search-standard`、`search-scoped`、`search-advanced`、`search-scoped-advanced`；`scopeOptions` 仅在范围搜索中开放且非空。 | `consumer.mjs describe search --context secondary-list-search` |
| ★ `titlebar` | 由 Pattern 负责全局标题分段与系统窗口控件；按一栏(`standalone`)/两栏(`brand`+`two-column-end`)/三栏(`brand`+`middle`+`three-column-end`)分段复用，左栏品牌段由 `primary-navigation-sidebar` Block 承载；Pattern B 当前对象动作优先写顶层 `detailActions`，不要与显式 `main-detail-actions` 槽位重复声明。 | `consumer.mjs describe titlebar --context main-detail-titlebar` |
| ★ `list-card` | 用于列表栏重复记录行，通过 `selected` 与详情区保持同步；动态筛选/分页/联动使用业务模块。 | `consumer.mjs describe list-card --context repeated-list-row` |
| ★ `input` / `form-field` | 保留明确字段标签与错误反馈；不要用 `placeholder` 代替标签，不要手写内部 class 覆写边框或阴影。 | `consumer.mjs describe input` / `describe form-field --context form-field` |
| ★ `table` | `columns` 与 `rows` 必须为数组；需要复杂筛选、排序、分页联动时结合业务模块与 `api/` 服务层。 | `consumer.mjs describe table` |
| ★ `accordion` / `collapsible` | 使用 `title`、`detail`、`expanded`、`disabled`、`state`；展开内容用 `content` 插槽，不要重复填写同一字段与插槽，不要传已废弃的 `size`/`unfocus`。 | `consumer.mjs describe collapsible` |

---

## 5. 全量组件分类用途清单（49）

仅用于按类别确认组件是否存在与大致用途；实际使用前用 `consumer.mjs describe <ID> [--context <场景>]` 读取单条接口。

### 导航类（10）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `titlebar` | 标题栏、窗口标题与对象级操作分段 | 场景：`global-titlebar`、`primary-navigation-titlebar`、`main-detail-titlebar`；两栏与三栏 `final-pane` 均支持 `main-detail-actions`（`titlebar-action-overflow`） |
| ★ `sidebar` | 侧栏二级导航列表 | 场景：`secondary-navigation`；支持 `collapsed: true`（`40×40` + 二级菜单）与展开态无图标 `showIcon: false` |
| ★ `primary-navigation-item` | 底部/侧栏一级主导航入口 | 场景：`primary-navigation-shell`；支持水平与竖向（`orientation: "vertical"`，收起态 `2px` 间距） |
| ★ `accordion` | 手风琴多段分组展开 | 动态参数 |
| ★ `collapsible` | 单组折叠与展开内容 | 动态参数 |
| `sub-tabs` | 次级子页签切换 | 动态参数 |
| `tabs` | 一级页签选项卡 | 动态参数（支持 `tabs`/`items`/`value`/`label`） |
| `breadcrumb` | 面包屑层级路径 | 动态参数（支持 `items`/`value`/`label`） |
| `pagination` | 分页与页码跳转 | 动态参数（支持 `value`/`total`/`label`） |
| `tree-view` | 父子层级树形目录 | 动态参数（支持 `nodes`/`selectedId`/`expandedIds`） |

### 操作类（4）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `button` | 主操作、工具栏操作、详情操作、危险操作按钮 | 两档尺寸：`standard` 40px / `small` 28px；新增 `secondary-brand`（灰底品牌蓝图标）、`icon-text-dropdown`（统一热区图标文本下拉）、`split-dropdown`（分裂下拉）；`icon-text-ghost` / `small-icon-text-ghost` 宽度随内容自适应（无 `120px` 最小宽） |
| `chips` | 可选标签与筛选项 | 动态参数 |
| `dropdown-menu` | 点击展开的下拉命令菜单 | 默认左对齐、空间不足右对齐；左侧图标统一 `20×20`（`--icon-size-md`）；新增 `variant: "contact"`（`320px` 宽、`40×40` 首字母头像、两行部门/邮箱、标题可隐藏 `showTitle`、底部固定操作） |
| `context-menu` | 右键上下文菜单 | 动态参数（支持 `label`/`value`/`items`） |

### 输入类（7）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `search` | 列表/正文搜索、范围搜索、高级搜索 | 场景：`secondary-list-search`、`search-standard`、`search-scoped`、`search-advanced`、`search-scoped-advanced`；外层容器使用 `<div role="search">`（避免 `<label>` 误触发左侧范围下拉） |
| ★ `input` | 单行文本输入框（填充 / 底线文本 / 底线联系人标签） | `underline-text` 与 `underline-people` 默认 `48px` 高、0.5px 底线、无 hover、聚焦右侧 `40×40` `icon-ghost` 通讯录按钮 |
| ★ `textarea` | 多行文本输入域 | 动态参数 |
| ★ `combobox` | 可搜索的组合选择框 | 动态参数 |
| `number-selector` | 数字步进选择器 | 动态参数 |
| `field` | 基础字段容器 | 动态参数 |
| `label` | 表单标签与文本标注 | 动态参数 |

### 选择类（11）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `select` | 标准下拉选择框 | 动态参数 |
| ★ `checkbox` | 复选框多选与勾选 | 场景：`selection-control` |
| ★ `switch` | 布尔开关切换 | 动态参数（`checked`/`disabled`） |
| `radio` | 单个单选按钮 | 动态参数 |
| `radio-group` | 单选按钮组 | 动态参数 |
| `segmented-button` | 分段互斥切换按钮 | 动态参数 |
| `native-select` | 原生样式下拉选择框 | 动态参数 |
| `slider` | 连续数值滑块 | 动态参数 |
| `calendar` | 日历视图 | 支持 `size: "default" | "small"`（周一起始 `一二三四五六日`；小尺寸 `body-l` 标题、**`body-s` 星期日期（12px/14px）**、`24×24` 热区/选中圆圈；其他月三级文本色）及 `eventDays`（`3×3` 浅蓝/选中白点/当天未选中品牌蓝点标记） |
| `date-picker` | 日期选择器 | 动态参数（支持 `label`/`value`） |
| `time-picker` | 时间选择器 | 动态参数（支持 `label`/`value`） |

### 容器类（5）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `list-card` | 列表项、记录摘要行与组合白色卡片 | 场景：`repeated-list-row`；`.tui-list-card-group` 为白底、内边距 `4px`、圆角 `12px`、项间 `0.5px` `--color-neutral-dark-10` 分割线、末项无分割线；右侧开关/复选框贴右对齐，支持标准灰色自适应宽度 `select` |
| ★ `form-field` | 带标签、必填标记、校验错误与只读表单 | 场景：`form-field`；新增 `readonly`（`data-layout="readonly"`，左标题二级文本色、右文本一级文本色、中间间距 `24px`、项间上下间距 `12px`） |
| `dialog` | 对话框弹窗 | 动态参数（`title`/`description`/`actionLayout`/`confirmLabel`/`cancelLabel`） |
| `alert-dialog` | 高危操作二次确认弹窗 | 动态参数（`title`/`description`/`confirmLabel`/`cancelLabel`） |
| `semi-modal` | 半模态抽屉/面板 | 支持 `size: "xl"`（`1110px`）等尺寸、`surface`/`mode` |

### 展示类（10）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| ★ `table` | 结构化数据表格 | 动态参数（`columns`、`rows`） |
| ★ `badge` | 状态角标、计数徽标 | 动态参数 |
| `status-tag` | 圆点状态标签（8×8 语义圆点 + 4px 间距，无底色） | 支持 `success`/`warning`/`danger`/`info`/`neutral` |
| ★ `avatar` | 用户头像展示 | 支持 `brand`（内部蓝）、`green`（外部绿）、`neutral`（灰底二级文本色）；`40×40` 使用 `title-s`；统一显示姓名首字母 |
| ★ `snackbar` | 操作结果轻提示与消息通知 | 动态参数 |
| `progress` | 任务进度条 | 动态参数 |
| `color-picker` | 颜色选择器 | 动态参数 |
| `alert` | 页面内持续提示/警告条 | 动态参数（`tone`/`title`/`message`/`detail`） |
| `tooltip` | 简短悬停文字提示 | 动态参数（`label`/`value`） |
| `popover` | 带结构化内容的气泡浮层 | 动态参数（`label`/`value`/`state`） |
| `hover-card` | 悬停预览卡片 | 动态参数（`label`/`value`）；内边距 **`20px`**、圆角 **`12px`**（`--radius-4`） |

### 特殊组件（1）
| 组件 ID | 用途 | 状态 / 场景说明 |
| --- | --- | --- |
| `attachment` | 邮件/记录附件条目与预览 | 场景：`message-attachment`；已归入 `card` Block 预览，下拉含 `打开 / 另存为 / 复制`，标题与详情间距 `4px`、右侧留白 `16px` 省略号截断 |
