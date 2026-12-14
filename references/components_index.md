# 组件、Block 与 Pattern 用途索引

按当前任务和窗格查用途，一次读取所选资产的接口。局部修改沿用已有 Pattern 和布局，只查询受影响的部分。

## Pattern 决定窗格

| 用途 | Pattern | 布局职责 |
| --- | --- | --- |
| 左侧导航切换右侧内容 | `pattern-a-two-pane` | 目录、设置或分类入口与内容区 |
| 浏览同屏的目录、对象列表和详情 | `pattern-b-three-pane` | 左栏导航，中栏选对象，右栏查看和操作当前对象 |
| 带工具栏的编辑或操作工作区 | `pattern-c-tool-workspace` | 导航、工作区工具栏和编辑内容 |
| 核心内容旁按需查看附加属性 | `pattern-d-inspector` | 主工作区和独立开合的检查器 |

执行 `node scripts/discover-page.mjs --task "<主要任务>"`，读取允许的 Pattern、窗格、槽位和滚动归属。涉及二级页面时附加 `--interaction secondary-page` 获取组合规则和设计系统入口。

## Block 复用窗格内的组合

| 用途 | Block | 使用范围 |
| --- | --- | --- |
| 按时间、状态或类别展开分组并选中对象 | `grouped-mail-list`（分组列表） | Pattern B 的中间列表栏，可用于工单、记录和消息 |
| 左侧带标题的导航分组可独立折叠 | `collapsible-navigation-group` | Collapsible 标题和组内 Sidebar Item；平铺导航使用 Sidebar 的 items |
| 标题栏一组操作随宽度收进「更多」 | `titlebar-action-overflow`（图标组） | Pattern B 当前对象的操作，支持纯图标和图标文字 |

从 `blockCandidates` 选中一项后，在同一查询加 `--block <ID>` 查看规则。搜索框和搜索结果通过组件与 Pattern 槽位查询。

## 组件完成具体交互

| 用途 | 组件或能力 | 使用要点 |
| --- | --- | --- |
| 当前范围的主要操作 | `button` / `page-primary-action` | 主操作走 Pattern 指定入口 |
| 切换左侧二级页面 | `sidebar` / `secondary-navigation` | 平铺用 items，折叠标题用 groups |
| 根据输入筛选列表 | `search` | 按当前窗格选择正文搜索或列表标题搜索 |
| 列出可选记录与摘要 | `list-card` / `repeated-list-row` | 保持选中态与详情数据同步 |
| 显示父子层级目录 | `tree-view` | 展开层级、当前节点与计数分别处理 |
| 单个栏级动作 | `toolbar-icon-action`、`toolbar-icon-text-action` | 分别用于纯图标和图标文字 |
| 页面提示或确认 | `alert`、`alert-dialog` | 分别用于持续提示和需要用户确认的操作 |

用 `node scripts/consumer.mjs find "<用途>" --pattern <ID> --region <窗格>` 查候选，再用 `node scripts/consumer.mjs describe <ID> --context <语义>` 读取参数、状态和槽位。默认读取当前场景接口。需要进一步说明时，读取该项的规范或示例。
