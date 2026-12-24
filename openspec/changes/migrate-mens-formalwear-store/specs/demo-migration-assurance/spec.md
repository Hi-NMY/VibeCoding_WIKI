# Spec Delta

## Purpose

为 `mens-formalwear-store` 迁入作品集建立可追溯的源审计、自动化与真实浏览器验收、动效逐帧证据和可复核发布契约，确保迁移不改源项目、不伪造证据，并可安全推进到 `test` 与 `prd`。

## ADDED Requirements

### Requirement: Source provenance and read-only migration boundary

迁移前 SHALL 记录源项目 `项目介绍.md` 的 `END`/`READY` 结束标记、真实目录结构、可运行页面、API 函数、mock/外部依赖、数据模型、图片与产品字段。源目录 `G:\AiCoding\bs-coding\mens-formalwear-store` MUST 保持只读；不得沿用旧结论或伪造不存在的截图、数据与能力。

#### Scenario: Audit the source before implementation

- **WHEN** 维护者审查迁移依据
- **THEN** 记录能定位到源项目的 `项目介绍.md`、`首次生成.md`、`页面要求主题色.md`、openspec 页面/业务文档、front/admin 路由与 API、service 数据模型、SQL 与 `uploads` 资源
- **AND** 源项目重点字段（项目名、标识、角色、平台、业务闭环、主题色与登录/演示数据）逐项给出出处

#### Scenario: Preserve the source checkout

- **WHEN** 迁移复制或转换源文件
- **THEN** 源项目没有因迁移产生的已跟踪、未跟踪、时间戳或内容改动
- **AND** 迁移输出只写入当前任务 worktree 与忽略的 `.oil-ui/`、`openspec/` 等本地目录

### Requirement: Planning and change-retention gate

迁移 MUST 以当前任务 worktree 中基于最新 `prd` 的独立分支开始，并在开始业务代码改动前完成 `proposal.md`、delta specs、`design.md`、`tasks.md` 且通过 `openspec validate <change> --strict`。任务授权视为 proposal 后的 apply 确认；完成后 MUST NOT 自动归档 change。

#### Scenario: Pass the planning gate

- **WHEN** 开始实施前检查规划产物
- **THEN** OpenSpec 权威目录位于当前任务 worktree，四类 artifacts 完整，strict validation 成功
- **AND** 工作区干净且分支包含最新可用 `prd` 基线

#### Scenario: Finish without archival

- **WHEN** 实施、验证与发布完成
- **THEN** `migrate-mens-formalwear-store` 仍保留在 active changes 且所有已完成任务的 checkbox 已更新
- **AND** 只有协调者另行明确要求时才执行归档

### Requirement: Automated migration contract coverage

迁移 SHALL 增加项目配置、manifest、工作区发现/收集、mock handlers、auth 与 storage 作用域、reset 顺序、preview source 边界、资源本地化和代表性业务状态转换的定向测试，并保留既有有效测试覆盖；既有测试只有在项目集合等假设确实变化时才最小更新。

#### Scenario: Run focused migration tests

- **WHEN** 维护者运行 `mens-formalwear-store` 定向测试
- **THEN** 测试证明两端入口、独立 seed/storage/auth、reset 顺序、沙箱与源边界、商品/库存/订单/支付/售后/评价等核心规则符合规格
- **AND** 测试失败必须被修复，不得通过放宽断言或删除有效覆盖来通过

#### Scenario: Update multi-project assumptions

- **WHEN** 既有测试假设只有一条或两条项目已发布预览
- **THEN** 测试改为断言包含 `mens-formalwear-store` 的准确多项目集合与入口路径
- **AND** `pet-toy-store`、`furniture-home-store` 的原始断言安全性不降低

### Requirement: Development and static real-browser verification

迁移 SHALL 在根开发模式与构建后的静态发布模式分别运行真实浏览器回归，至少覆盖 `2560×1440` 与 `390×844`。验证 MUST 使用真实作品集目录、详情、封面、iframe、页面与 mock 交互，而不是只检查 HTTP 200 或伪造截图。

#### Scenario: Verify the complete preview journey

- **WHEN** 浏览器从作品集进入 `mens-formalwear-store` 的 front 或 admin
- **THEN** 匹配的 preview-ready 握手完成，页面在 iframe 中渲染真实内容，hash 路由在站内切换
- **AND** 无失败请求、4xx/5xx、坏图、console/page error、popup、外部请求、真实 `/api` 网络请求或页面级横向溢出

#### Scenario: Verify geometry, fullscreen, and reset

- **WHEN** 在两个必需视口打开、缩放、全屏并退出预览，或分别登录两端修改数据后执行重置
- **THEN** iframe 逻辑视口保持 `2560×1440`，舞台等比居中且全屏目标只指向演示舞台，Escape/退出/重置可用
- **AND** 重置先恢复当前项目与端的 seed，再精确清理该端 auth/session 与内存登录态，ack 成功、重载回到未登录初始页，重新登录后修改已消失且 decoy keys 保留

### Requirement: Motion verification on real frames

涉及路由、弹层、抽屉、弹窗、Toast、筛选/收藏和滚动等动效 MUST 使用 Oil Motion Effect 在真实运行页面执行自动化排查与 10× 慢放逐帧检查，覆盖桌面与移动视口及 `prefers-reduced-motion`。硬错误 MUST 清零，警告 MUST 修复或记录具体理由。

#### Scenario: Audit and inspect motion

- **WHEN** `motion_check.mjs` 对首页、商品筛选/详情、登录/购物袋、管理端抽屉/弹窗与减少动态效果模式运行
- **THEN** 报告显示硬错误为 0，所有保留警告有可核查说明
- **AND** 维护者实际打开逐帧 PNG 检查白边、拉伸、闪灭重播、空白断层、焦点丢失、滚动泄漏与弹层卡死，并将报告和帧图保存在忽略的 `.oil-ui/`

### Requirement: Reviewable release and branch promotion

发布 SHALL 只在定向测试、完整 `npm test`、`npm run build`、strict OpenSpec validation、`git diff --check`、开发/静态浏览器与动效验收全部通过且最终 diff 只包含本任务必要改动后执行。发布 MUST 先在变更分支提交并推送，再按非 force 方式合并推送 `test`、`prd`，并保持 `main` SHA 与既有项目不变。

#### Scenario: Promote the verified migration

- **WHEN** 所有门禁通过且最终 diff 审核完成
- **THEN** 形成清晰发布提交并推送当前变更分支，随后以 no-ff 合并方式依次推送 `test` 与 `prd`
- **AND** 核对本地与远端 SHA、`test`/`prd` 发布树一致、`main` 未变、无 force push 或历史重写

#### Scenario: Report incomplete verification honestly

- **WHEN** 任一硬门禁失败、浏览器/动效证据缺失或发布链路冲突
- **THEN** 不宣称发布完成，向协调者报告已完成部分、失败证据、阻塞原因与所需决定
- **AND** 不以降级测试、伪造截图、清理整个 storage 或跳过任务 checkbox 掩盖失败
