# Spec Delta

## ADDED Requirements

### Requirement: Development-mode menswear preview preparation

根 `npm run dev` SHALL 在启动作品集开发服务器前构建共享 mock runtime 与 manifest 中所有已发布演示端，包括 `mens-formalwear-store` 的 front 和 admin。开发中间件 MUST 按 manifest 的 `entryPath` 托管两端独立构建产物，保留作品集 HMR，对缺失产物返回显式 503、拒绝路径穿越，且 MUST NOT 把 `/demos/mens-formalwear-store/**` 回退为作品集 HTML。

#### Scenario: Start the complete workspace

- **WHEN** 维护者执行根 `npm run dev` 且 manifest 已发布 `mens-formalwear-store`
- **THEN** mock runtime 与所有已发布 demo 端（含 `mens-formalwear-store/front` 与 `admin`）完成独立构建后再由作品集 Vite 监听
- **AND** `/demos/mens-formalwear-store/front/` 与 `/demos/mens-formalwear-store/admin/` 各返回自身 HTML、脚本、样式与本地图片

#### Scenario: Request missing or escaping artifact

- **WHEN** 请求缺失的 `mens-formalwear-store` 构建产物或尝试通过编码/相对路径越出该端目录
- **THEN** 开发服务器返回明确的不可用或非法路径响应
- **AND** 不泄露其他项目文件，不返回作品集入口文档，不伪造演示已就绪

### Requirement: Collected menswear static artifact

根 `npm run build` SHALL 收集且仅收集一次 `mens-formalwear-store` 的 front 与 admin 构建到同一 `dist` 下的 `/demos/mens-formalwear-store/{front|admin}/`。收集后的入口 MUST 保持项目专属资源 base，并可在无 Spring Boot、MySQL、Redis、外部文件服务、真实支付/物流/短信服务的情况下独立运行。

#### Scenario: Build and inspect the release artifact

- **WHEN** 维护者执行根 `npm run build`
- **THEN** 共享 runtime、作品集、`pet-toy-store`、`furniture-home-store` 与 `mens-formalwear-store` 两端全部构建成功
- **AND** `dist` 中存在 `dist/demos/mens-formalwear-store/front/index.html` 与 `dist/demos/mens-formalwear-store/admin/index.html`，且两端资源互不交叉、无重复命名空间

#### Scenario: Serve the collected static artifact

- **WHEN** 通过仓库静态预览服务访问发布 `dist`
- **THEN** 作品集目录/详情/真实封面、`mens-formalwear-store` 双端 iframe、hash 导航与直接刷新、主要 mock 交互、图片和重置流程均可用
- **AND** 无坏图、4xx/5xx、console/page error、外部网络请求或非 mock `/api` 网络请求

### Requirement: Menswear release contract and branch identity

`mens-formalwear-store` 发布 MUST 使用已有 Cloudflare 契约（Build command `npm run build`、Output directory `dist`），并在全部门禁通过后以变更分支 → `test` → `prd` 的非 force 链路推进。`test` 与 `prd` MUST 指向同一已验证发布内容（允许各自合并提交但发布树一致），本地与远端引用 MUST 核对，`main` MUST 保持未变。

#### Scenario: Promote after gates pass

- **WHEN** 定向测试、完整 `npm test`、`npm run build`、strict OpenSpec validation、`git diff --check`、开发与静态浏览器回归及动效逐帧验收全部通过
- **THEN** 创建并推送仅含本任务必要改动的发布提交，再依次合并并推送 `test`、`prd`
- **AND** 记录变更提交、两个 merge 提交、本地/远端 SHA、`test`/`prd` 树一致性、`main` 未变和干净工作区状态

#### Scenario: Refuse unsafe or unverified release

- **WHEN** 任一硬门禁失败、存在无关/既有未提交改动混入风险、或合并需要改写历史/force push
- **THEN** 不执行发布操作，不修改 `main`，不归档 OpenSpec change
- **AND** 向协调者报告实际阻塞、已完成证据和待决定事项
