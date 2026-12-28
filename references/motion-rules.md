# 动效与无障碍降级规范

编写业务模块的过渡、折叠、状态切换与局部反馈时遵守以下边界：

- 仅对明确属性设置过渡（如 `opacity`、`transform`、`max-height`），禁止 `transition: all`、无意义循环动画、整表重播与延迟表单提交。
- 时长分级：悬停/淡入/图标反馈约 `140ms`，面板切换/局部展开约 `240ms`，侧栏或大区域展开约 `400ms`；优先复用现有 Token 与语义变量。
- 必须响应 `@media (prefers-reduced-motion: reduce)` 取消位移动画与过渡；功能完成、状态提示与焦点转移不得依赖 `transitionend` 事件。
- 业务模块 `mount()` 返回的 `cleanup()` 必须清理所有 `setTimeout`、`requestAnimationFrame`、`ResizeObserver`/`IntersectionObserver` 与事件监听；异步回调需忽略过期任务结果（可配合 `createModuleState().run/cancel`）。
- 频繁刷新的数值与搜索过滤结果直接更新，不重复播放入场动画；复制成功提示仅在写入剪贴板成功后显示。
