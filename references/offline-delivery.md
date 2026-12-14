# 本地构建与预览

在已有项目中编辑 `page-input.json` 和 `src/`，然后对同一个目录运行 build。新项目先初始化：

```sh
node "<RULES_ROOT>/scripts/page.mjs" init --artifact-folder "<产物父目录>" --name coremail-inbox
node "<RULES_ROOT>/scripts/page.mjs" build --project "<初始化返回的 project>"
node "<RULES_ROOT>/scripts/page.mjs" entry --project "<初始化返回的 project>"
```

`--artifact-folder` 使用环境提供的产物父目录。省略时读取 `ARTIFACT_FOLDER`，再回退到当前工作目录。新项目按英文短横线命名，同名依次追加 `-2`、`-3`。明确指定完整目录时用 `--project-dir`，已存在会报告冲突。已有完整页面输入可加 `--input <page-input.json>`，需要中英文时加 `--i18n`。初始化结果提供真实工程路径和计划入口。源码规则见 [消费输入](consumer-input.md)。

build 使用现有的组件、Pattern 和 HTML 生成链，先校验声明与源码，再写出根目录的 `index.coremail.html`。双击该文件即可操作，配套脚本、样式和资源位于 `.text-to-ui/preview/`。分享时保留整个工程，包括隐藏目录。构建需要 Node.js 20+ 和已安装技能，打开预览无需服务器或依赖安装。

现有 `generate` 命令仍可用。已有项目若使用 `index.html`，重新构建沿用该文件。修改已生成源码后，也可用 `page.mjs export --project <项目目录>` 更新根目录预览。构建和导出单独记录在 `.text-to-ui/delivery.json`，`page.mjs entry` 返回正式入口、状态和变更文件。链接失败会保留上次成功预览。浏览器验证按[离线预览检查](consumer-preview-check.md)执行。

## 按需导出

- 只分享一个文件时运行 `node scripts/page.mjs export --project <项目目录> --format single-file`。
- 需要独立离线目录时用 `--format multi-file`。导出的目录有自己的 `index.html`、运行脚本、样式、资源和 `src/` 源码快照。可用 `--out out/mail/index.html` 指定位置。

链接器支持静态 ES 模块与本地资源，并会报告循环依赖、可变导出、动态 import、import.meta 或运行时资源加载。浏览器本地存储受 `file://` 策略影响。
