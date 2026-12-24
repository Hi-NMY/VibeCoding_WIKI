# Proposal

## Why

栖居家居的用户端、管理端和共享 mock 实现已经进入发布分支，但对应提交没有可追踪的 OpenSpec change，仓库还把 `openspec/` 整体忽略，导致迁移范围、验收证据和发布门禁无法在 Git 历史中核验。现在需要在不回滚既有实现、不影响其他项目的前提下，为该项目建立完整的规格、实施任务和回归门禁，并完成 `change -> test -> prd` 发布。

## What Changes

- 启用仓库级 OpenSpec 目录并提交本项目完整 change 产物，使 proposal、delta specs、design、tasks 和 strict validation 都可追溯。
- 审慎复用当前 `prd` 中已经合并的栖居家居用户端与管理端，不重复迁移、不回滚或覆盖后续项目，只核对源项目范围与现有实现的一致性。
- 复核集中项目配置中 `furniture-home-store` 的唯一记录、真实元数据、双端 `available`、`entryPath` 和 `resetSupported`，保持其他项目记录不变。
- 复核两端独立 Vite 构建、安全 `base`、hash 路由、按项目与端隔离的 seed、storage key、共享 `@vibe-coding-wiki/mock-runtime` 和启动时序。
- 复核同源 iframe、`preview-ready` 请求匹配、固定 `2560x1440` 逻辑画布、等比缩放、仅舞台全屏、返回行为、无 popup 权限以及版本化 reset/ack 与精确清理顺序。
- 在开发模式与静态构建中执行 `2560x1440`、`390x844` 回归，覆盖双端主要页面、关键数据修改、重置、重新登录、资源加载、控制台与布局；保存真实截图、motion 检查结果和机器可核验报告到忽略目录。
- 修复回归中发现的阻断问题，跑完 playbook 要求的定向测试、完整 `npm test`、strict OpenSpec validation 与 `git diff --check`，随后提交并依次发布到 `test`、`prd`，不改动 `main`。

## Capabilities

### New Capabilities

- `furniture-home-store-demo`: 定义栖居家居项目在作品集中的真实元数据、双端可运行边界、共享 mock runtime、作用域状态、iframe 预览与 reset 协议。

### Modified Capabilities

暂无。现有作品集、预览宿主和静态交付能力保持既有契约，本 change 只补充栖居家居项目特有行为与验证。

## Impact

- 主要核验 `apps/portfolio/src/data/projects.js`、`demos/furniture-home-store/front`、`demos/furniture-home-store/admin`、`packages/mock-runtime`、工作区构建/开发工具和对应单元与浏览器测试。
- 修正 `.gitignore` 对 `openspec/` 的忽略，提交本 change 的完整 OpenSpec 产物；`.oil-ui/` 继续忽略，只作为本地验收证据。
- 不修改只读源项目 `G:\AiCoding\bs-coding\furniture-home-store`，不新增真实支付、物流、数据库或外部存储依赖，不改变其他项目配置，不触碰 `main`。
