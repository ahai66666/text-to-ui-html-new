# 项目业务源码

- `pages/<页面 ID>/` 放页面业务模块、私有组件和样式。现有 `page-input.json` 在项目根目录，负责组件、Pattern 与交互声明。
- `api/<业务>.js` 提供异步业务接口。示例数据放 `api/mock/`，由服务模块读取。页面通过服务获取数据。
- `assets/uploads/` 放页面素材。
- 启用双语时，在 `i18n/locales/zh-cn.js` 和 `i18n/locales/en.js` 中填写对应的字典。界面文案和枚举显示名进入词典，开放业务记录由服务提供。

从技能目录运行 `node scripts/page.mjs build --project "<工程目录>"`，然后双击工程根目录的 `index.coremail.html`。分享时保留整个工程文件夹。
