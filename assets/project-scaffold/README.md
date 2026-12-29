# 项目业务源码

- `pages/<页面 ID>/` 放单个页面的业务模块（`index.js` 导出 `mount(host, ctx)` 返回 `unmount()`）、私有组件和带页面作用域的样式（`[data-page="<页面 ID>"]` 或页面专属前缀）。
- `shared/` 放多页共享状态与事件总线；`page-input.json` 在项目根目录，负责组件、Pattern 与交互声明。
- `api/<业务>.js` 提供异步业务接口。示例数据放 `api/mock/`，由服务模块读取，页面不得直接导入 `mock/`。
- `assets/uploads/` 或 `assets/<页面 ID>/` 放页面素材；标准组件与官方 Block 直接从 `@text-to-ui/components-html` 及 `@text-to-ui/components-html/blocks/<block-id>` 导入，不在 `src/` 下复制副本。
- 启用双语时，在 `i18n/locales/zh-cn.js` 和 `i18n/locales/en.js` 中填写对应的字典。界面文案和枚举显示名进入词典，开放业务记录由服务提供。

从技能目录运行 `node scripts/page.mjs build --project "<工程目录>"` 与 `node scripts/page.mjs check --project "<工程目录>"`，然后双击工程根目录的 `index.<项目名>.html`。分享时保留整个工程文件夹。
