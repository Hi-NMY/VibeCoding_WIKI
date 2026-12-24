# Tasks

## 1. 基线核对与 OpenSpec 门禁

- [x] 1.1 记录当前分支、工作区状态、`main/test/prd`、旧家具迁移分支和合并关系；确认工作分支从最新 `prd` 快进建立且不删除、不覆盖任何既有工作区、会话或历史提交，并用 `git status`、`git log --graph`、`git merge-base --is-ancestor` 核对。
- [x] 1.2 解除 `.gitignore` 对 `openspec/` 的忽略，初始化 `spec-driven` 根并提交 `furniture-home-store-migration-completion` 的 proposal、delta spec、design 与 tasks；运行 `openspec status --change furniture-home-store-migration-completion --json` 和 `openspec validate furniture-home-store-migration-completion --strict` 确认四类产物完整且通过。

## 2. 集中配置与源项目边界

- [x] 2.1 只读检查源项目 `项目介绍.md`、用户端/管理端结构与现有 migration commit，对照核验 `apps/portfolio/src/data/projects.js` 中唯一 `furniture-home-store` 记录的标题、摘要、日期、框架、功能、分类、存在端、双端预览入口与截图；确认其他项目记录未被本轮改动。
- [x] 2.2 运行 manifest、项目配置、构建收集与开发工作区定向测试，确认 `furniture-home-store` 两端均被列为 available、入口路径唯一、根构建可收集且缺失或越界入口会被拒绝。
- [x] 2.3 核对两端 workspace 名称、共享 mock runtime 依赖、安全 Vite `base`、hash 路由、启动安装和只读源项目边界；运行 `tests/furniture-home-store-preview-source.test.js` 并确认无 `target="_blank"`、`window.open`、真实 `/api` 代理或源目录引用。

## 3. 共享 Mock、隔离状态与领域契约

- [x] 3.1 运行家具 mock handler 契约测试，核验用户端 60 条与管理端 74 条接口路径均由项目 handler 覆盖，并实际通过消费者/管理员认证、商品与 SKU、购物车、幂等下单支付、通知、评价、库存约束、履约状态、售后审核、模拟退款与免费维修流程。
- [x] 3.2 运行家具 auth/storage scope 测试与 mock runtime 测试，核验 front/admin 领域状态与 auth 使用项目专属 storage key，清理只删除目标键并保留作品集、其他项目和另一端 decoy；确认 reset 先恢复 seed、再清 session、后确认并 reload。
- [x] 3.3 核对用户端与管理端 seed 和 handler 的真实修改语义，确认所有外部文件上传、支付、退款、物流与存储均为明确本地 mock 回退，并运行相关源码边界测试覆盖无 `/profile/`、无 `localhost:10086`、无旧构建/QA/lockfile 产物。

## 4. iframe 协议、导航、全屏与返回

- [x] 4.1 运行 preview message、preview ready、demo middleware、preview host 与静态 server 定向测试，核验版本化请求匹配、同源 iframe、无 popup sandbox、唯一实例、匹配 ready、错误与超时恢复、缺失产物 503 与路径穿越拒绝。
- [x] 4.2 在真实浏览器中打开用户端与管理端，核对 `2560x1440` 逻辑尺寸、16:9 等比缩放、居中与无页面横向溢出；请求舞台全屏并确认 `fullscreenElement` 仅为 `.preview-stage`，Escape 后路由和唯一 iframe 保持不变。
- [x] 4.3 点击家具商品卡片、用户端订单/账户入口与管理端菜单，确认 hash 路由留在 iframe、无 popup、无 `Blocked opening`、唯一 iframe 不变；验证作品集返回链接和浏览器返回均能离开预览并回到项目详情。

## 5. 双模式双视口回归与真实动效证据

- [x] 5.1 按 lockfile 重新安装依赖并运行根开发流程，确认先成功构建 mock runtime、家具用户端、家具管理端和其他发布 demo，再启动作品集；直接请求家具两端 `/demos/furniture-home-store/<side>/` 返回各自入口而非作品集 HTML，并记录开发服务器地址与命令。
- [x] 5.2 运行家具开发模式浏览器套件，覆盖 `2560x1440` 与 `390x844` 的 front/admin 主要页面、筛选、SKU、尺寸适配、购物车结算支付、库存调整、履约、退款、上传、资源加载、console/page error、popup 与 reset 后重新登录 seed；确认测试通过并把命令、结果和截图/报告路径写入 `.oil-ui/furniture-home-store-migration-completion/`。
- [x] 5.3 执行 `npm run build:all` 并从最新根 `dist` 启动静态预览，运行家具静态浏览器套件和完整静态浏览器矩阵；确认双端双视口与开发模式结果一致，所有资源 200、无控制台阻断错误，并将静态服务器端口与结果写入 `.oil-ui/furniture-home-store-migration-completion/`。
- [x] 5.4 对开发模式家具首页、弹层/抽屉、筛选和 iframe 预览运行 `oil-motion-effect` 的 `motion_check.mjs --audit`（桌面与 `390x844`），必要时录制关键交互 10× 逐帧接触表；亲眼看图确认无白边、拉伸、闪灭重播、空白断层、弹层残留、焦点泄漏或 reduced-motion 位移，硬 `✗` 清零并保存证据路径。

## 6. 完整门禁与发布核验

- [x] 6.1 运行家具定向测试、完整 `npm test`、`git diff --check` 和 `openspec validate furniture-home-store-migration-completion --strict`；确认所有本轮任务完成、构建产物来自当前工作树、只读源项目未改动，记录每条命令退出码与结果。
- [ ] 6.2 审阅最终 diff 与文件清单，确认仅包含本 change、OpenSpec 忽略规则、必要家具测试/修复和证据说明；形成清晰提交并推送 `Hi-NMY/furniture-home-store-migrate-20261225`，创建并记录 PR URL。
- [ ] 6.3 按 `change -> test -> prd` 顺序合并并推送，禁止 force push、禁止改动 `main`；确认远端 `test` 与 `prd` 指向同一发布提交、PR 已合并、Cloudflare 部署完成，并核验公开作品集与家具双端预览 URL 可访问且返回正确入口。

## Workflow follow-up

- 本轮保持 change 活跃，不自动归档；owner 要求归档时再同步主 spec 并移动 change。
- 发布后将 PR、提交 SHA、测试结果、证据目录、公开 URL 和残余风险记录到对应 Orca item，不写入 Bot memory。
