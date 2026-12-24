# Spec Delta

## Purpose

定义栖居家居在 VibeCoding WIKI 中作为独立可运行演示的公开元数据、双端运行边界、共享 mock 状态、iframe 预览协议与双模式验收行为，确保用户端和管理端都能真实操作且不污染其他项目。

## ADDED Requirements

### Requirement: Verified project registration

作品集集中项目配置 SHALL 仅保留一条 `furniture-home-store` 记录，且其标题、简介、日期、框架、功能、业务分类、存在端、预览入口、截图和主题 MUST 与已核验源项目事实一致；其他项目记录 MUST 保持不变。

#### Scenario: List the migrated project

- **WHEN** 访客打开项目目录或详情
- **THEN** 系统展示栖居家居的真实标题、摘要、更新时间、框架、功能、业务分类和 C 端/管理后台支持状态
- **AND** `furniture-home-store` 在集中配置中只出现一次

#### Scenario: Preserve neighboring projects

- **WHEN** 本 change 更新或验证项目配置
- **THEN** 其他项目的 slug、元数据和预览发布状态保持不变
- **AND** 配置校验继续拒绝重复 slug、重复部署路径和越界资源路径

### Requirement: Independent dual-surface delivery

用户端和管理端 MUST 作为两个独立 Vite workspace 构建，分别使用安全的 `/demos/furniture-home-store/front/` 与 `/demos/furniture-home-store/admin/` 基准路径、hash 路由和项目自有静态资源；任一端构建失败或产物缺失时 MUST 阻止错误产物被当作可用预览交付。

#### Scenario: Build both surfaces

- **WHEN** 执行根构建或开发前准备
- **THEN** mock runtime、用户端和管理端均按 workspace 顺序完成构建
- **AND** 收集后的根 `dist` 同时包含两端入口和资源

#### Scenario: Enter a deep route

- **WHEN** 用户刷新或直接打开任一 hash 路由
- **THEN** 当前端保持自己的基准路径和路由状态
- **AND** 页面不请求只读源项目、真实 `/api` 服务或越界文件路径

### Requirement: Project-owned shared mock runtime

两端业务接口 SHALL 由演示自有 handler 与独立 seed 接入共享 `@vibe-coding-wiki/mock-runtime`，并按项目、端和用途隔离持久化键；测试 MUST 覆盖用户端选品到履约以及管理端库存、履约、售后、评价与配置修改。

#### Scenario: Mutate and reload one side

- **WHEN** 用户端提交订单或在管理端调整库存
- **THEN** 当前端的 mock 状态持久化到该端专属键并在刷新后保留
- **AND** 另一端的 seed 与状态不被读取或修改

#### Scenario: Exercise core domain flows

- **WHEN** 自动化或浏览器分别驱动用户端和管理端
- **THEN** 登录、筛选、SKU、购物车、结算、模拟支付、订单、库存、履约、退款、维修和内容修改均通过项目 handler 响应
- **AND** 支付、退款、物流与存储保持明确的前端 mock 语义

### Requirement: Sandboxed iframe preview lifecycle

作品集 MUST 通过同源 iframe 展示两端预览，不授予 popup 权限；iframe 仅在路由与首帧稳定后发送匹配请求的 `preview-ready`，内部逻辑视口 MUST 固定为 `2560x1440` 并按 16:9 等比适配宿主舞台。

#### Scenario: Open a published preview

- **WHEN** 访客从项目详情打开用户端或管理端
- **THEN** 系统只挂载一个同源 iframe 并等待匹配项目、端和请求标识的就绪消息
- **AND** iframe 内布局视口保持 `2560x1440`，外层舞台缩放后不拉伸、不越界且页面无横向溢出

#### Scenario: Preview startup fails

- **WHEN** 路由启动失败、超时或请求标识不匹配
- **THEN** 宿主显示可恢复的运行失败状态而不是永久遮挡
- **AND** 相同信息不会被不相关项目或过期请求误认为当前预览就绪

### Requirement: In-frame navigation and scoped fullscreen

演示站内链接 SHALL 留在当前 iframe 的 hash 路由并允许返回作品集；浏览器 MUST NOT 因演示内部入口尝试新建窗口。全屏只作用于预览舞台，并继续提供退出、重置和 Escape 行为。

#### Scenario: Navigate within the demonstration

- **WHEN** 访客点击商品、订单、管理菜单或其他站内入口
- **THEN** hash 路由在同一 iframe 内变化且不触发 popup
- **AND** 浏览器返回与作品集返回入口仍可离开当前预览

#### Scenario: Enter and leave fullscreen

- **WHEN** 访客请求全屏预览
- **THEN** `fullscreenElement` 是预览舞台而非整个文档或作品集页面
- **AND** 舞台内保留退出与重置控制，Escape 退出后 iframe 路由和唯一实例保持不变

### Requirement: Versioned scoped reset sequence

收到与当前项目、端和请求标识匹配的版本化 reset 请求时，演示 MUST 先恢复该端领域 seed，再精确清理该端 auth/session 与内存登录态，最后确认成功并回到未登录初始页；任一清理失败时 MUST 返回失败且不得假装完成。reset MUST NOT 清空整个 origin storage。

#### Scenario: Reset a logged-in surface

- **WHEN** 已登录用户在任一端修改领域数据后触发重置
- **THEN** 领域状态恢复为 seed，当前端 auth 与内存登录态被清除，页面回到该端未登录初始路由
- **AND** 作品集与其他项目的同名类 decoy storage 保持不变

#### Scenario: Reject unrelated reset messages

- **WHEN** 消息缺少版本、请求标识，或项目、端不匹配
- **THEN** 演示忽略该消息且不修改状态、storage 或当前路由

### Requirement: Dual-mode viewport regression evidence

开发服务器与收集后的静态站点 MUST 在 `2560x1440` 和 `390x844` 视口下运行真浏览器回归，验证双端主要页面、关键点击、资源加载、几何、全屏、返回、reset 与控制台；验收证据 MUST 来自真实运行并保存在忽略目录。

#### Scenario: Run development mode

- **WHEN** 从根开发流程启动作品集
- **THEN** `/demos/furniture-home-store/front/` 与 `/admin/` 返回各自真实入口并可在 iframe 内完成主要流程
- **AND** 无失败请求、4xx/5xx 资源、console error、page error、popup 或跨源 `/api` 请求

#### Scenario: Run collected static mode

- **WHEN** 从根 `dist` 启动静态预览
- **THEN** 与开发模式相同的双端、双视口和 reset 行为成立
- **AND** 截图、报告和动效逐帧结果真实反映该次构建，可追溯到对应提交与测试命令
