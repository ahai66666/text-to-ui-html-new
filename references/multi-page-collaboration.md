# 多人多页协作与合并规范

适用：多名设计师或多次 AI 会话分别开发不同页面（如邮件、日历、联系人、设置），最终合并进同一个离线项目。单页交付同样遵守这些边界，确保后续合入其他页面时不串样式、不串事件、不改公共壳。

## 1. 文件领地隔离（零 Git 冲突）

每人只修改自己负责页面的目录与数据服务，不碰他人页面目录与公共壳：

- 页面源码：`src/pages/<page-id>/index.js`、`src/pages/<page-id>/styles.css`（及本页子模块）
- 页面服务与 Mock：`src/api/<page-id>.js`、`src/api/mock/<page-id>.js`
- 页面素材：`src/assets/<page-id>/`
- 公共契约（由主设计师维护）：`src/shared/`、`project-contract.json`

初始化新页面可使用：

```sh
node scripts/page.mjs add-page --project "<PROJECT_DIR>" --page <page-id> --label "<页面名>" --icon "<图标别名>"
```

构建中间产物（`.text-to-ui/`、`components/`、`styles/`、`generated-*`、`*-scene.json`、`html-page-manifest.json`、`component-usage.json`、`main.js`）由 `.gitignore` 排除，不提交进 Git；合并源码后统一运行 `page.mjs build` 重建。

## 2. 统一页面插拔协议

每个独立页面在 `src/pages/<page-id>/index.js` 中导出统一生命周期：

```js
export const pageMeta = { id: "calendar", label: "日历", icon: "primary-level/calendar" };

export function mount(host, ctx = {}) {
  const controller = new AbortController();
  host.setAttribute("data-page", pageMeta.id);
  // 渲染与事件监听绑定到 host，外部监听传 { signal: controller.signal }
  return function unmount() {
    controller.abort();
    // 清理定时器、挂到 document.body 的弹窗/浮层
  };
}
```

- 禁止直接覆盖公共节点事件属性（如 `pane.onclick = ...`、`document.onkeydown = ...`、`window.onresize = ...`），统一使用 `addEventListener` 并在 `unmount()` 或 `AbortController` 中清理。
- 所有 `document`/`window` 监听、`setInterval` 以及挂载到 `document.body` 的浮层必须在 `unmount()` 中销毁。

## 3. 样式与命名空间隔离

- `src/pages/<page-id>/*.css` 中每条规则必须限定在页面作用域内（推荐 `[data-page="<page-id>"]`、`[data-composition-id="..."]` 或页面专属短前缀类，如 `.p-calendar-*`）。
- 禁止在页面 CSS 中写裸 `:root`、`html`、`body`、`*`、裸标签选择器（`button`、`input`、`ul`、`dialog` 等）或裸通用类名（`.header`、`.toolbar`、`.sidebar`、`.card`、`.modal`、`.panel`、`.row`、`.item`、`.btn` 等）。
- 页面内 DOM `id`、自定义事件名（`CustomEvent`）与本地存储键统一加 `<page-id>:` 或 `<page-id>-` 前缀，避免跨页重名。

## 4. 跨页零直连与公共组件零副本

- **禁止跨页直连**：`src/pages/<A>/` 不得直接 `import` `src/pages/<B>/` 的文件；共享状态（如当前账号）和跨页跳转（如 `ctx.navigate("mail", payload)`、`ctx.toast(...)`）统一通过 `ctx` 或 `src/shared/` 传递。
- **禁止复制受管组件**：严禁把 Skill 组件或 Block 复制到 `src/skill/` 或 `src/components/_runtime/`。业务模块需要动态调用标准组件或官方 Block 时，直接从受管路径导入：
  - 标准组件：`import { renderHtmlComponent } from "@text-to-ui/components-html"`
  - 官方 Block：`import { renderScheduleCard } from "@text-to-ui/components-html/blocks/card"`（支持 `card`、`collapsible-navigation-group`、`grouped-mail-list`、`icon-button-group`、`primary-navigation-sidebar`、`titlebar-action-overflow`）

## 5. 可选团队共享契约（`project-contract.json`）

多人开工前可在项目根目录放置一份精简契约文件，让所有 AI 读到同一份口径：

```json
{
  "schemaVersion": 1,
  "project": "coremail",
  "skillVersion": "0.1.1",
  "pages": [
    { "id": "mail", "label": "邮件", "icon": "primary-level/mail" },
    { "id": "calendar", "label": "日历", "icon": "primary-level/calendar" },
    { "id": "contacts", "label": "联系人", "icon": "primary-level/contacts" }
  ],
  "sharedState": ["account"],
  "sharedEvents": ["app:navigate", "app:toast"]
}
```

每次修改与合并前后运行 `node scripts/page.mjs check --project "<PROJECT_DIR>"`，自动校验跨页引用、组件副本、CSS 作用域、共享事件覆盖、监听器清理与契约版本一致性。
