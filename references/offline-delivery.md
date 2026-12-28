# 本地构建与交付

新项目使用环境提供的 `artifact-folder`。显式传 `--artifact-folder` 优先，其次读 `ARTIFACT_FOLDER`，未提供时使用当前工作目录。英文短横线名称同名时追加 `-2`、`-3`。明确指定完整新目录时用 `--project-dir`，已存在会报告冲突。已有项目沿用原目录。

```sh
node "<RULES_ROOT>/scripts/page.mjs" init --artifact-folder "<artifact-folder>" --name records-demo
node "<RULES_ROOT>/scripts/page.mjs" build --project "<初始化返回的 project>"
```

初始化时可加 `--input <page-input.json>` 导入页面输入，双语项目加 `--i18n`。[源码、服务和 Mock](consumer-input.md#源码mock-与中英文) 保存在 `src/`。新增图标时先执行 [图标取用](icon-selection.md)。

build 校验页面输入、组件契约、源码和词典，然后刷新 `public/library/` 的经典脚本、样式、资源与项目根目录的 `index.<project-name>.html`。直接双击 build 返回的 `htmlPath` 即可操作。预览无需服务、Vite 或安装依赖。源码变更后重跑 build。分享时保留整个工程。

已有项目可继续使用 `index.html` 或 `index.coremail.html`。`generate` 仍可用，局部变更支持 `--revision`。用 `page.mjs entry --project <目录>` 查看登记入口、状态和受变更影响的文件。构建失败保留上次成功预览。

按需用 `page.mjs export --project <目录> --format single-file` 导出单文件，或 `--format multi-file` 导出独立多文件目录。

离线链接器支持静态 ES 模块和本地资源，循环模块、动态 import 和运行时资源加载会报错。构建完成后单独验证关键交互。
