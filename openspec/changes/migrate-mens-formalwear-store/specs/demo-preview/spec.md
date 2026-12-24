# Spec Delta

## ADDED Requirements

### Requirement: Menswear hash routes stay inside the preview iframe

`mens-formalwear-store` 两端 MUST 使用 hash 路由与项目专属 `base`，所有站内链接 MUST 在同一 iframe 的 hash 中跳转。预览沙箱 MUST NOT 新增 `allow-popups`，演示 MUST NOT 使用 `target="_blank"`、`window.open` 或其他新浏览上下文规避路由。

#### Scenario: Click internal menswear routes in the iframe

- **WHEN** 访客在演示 iframe 内点击首页、本季系列、场景指南、品牌理念、会员礼遇、商品详情、购物袋、订单、售后或管理端菜单/详情入口
- **THEN** 只有当前 iframe 内的 hash 路由变化，驻留在 `/demos/mens-formalwear-store/{front|admin}/`
- **AND** 不发生 `Blocked opening`、popup、新标签页或作品集宿主跳转

#### Scenario: Keep preview host unchanged

- **WHEN** 演示内发生成功或失败的导航
- **THEN** 作品集选中项目仍为 `mens-formalwear-store`，返回入口仍回到同一项目详情
- **AND** 另一个演示或 `furniture-home-store`、`pet-toy-store` 的 iframe/状态不受影响

### Requirement: Uniform canvas, stage-only fullscreen, and required viewports

预览宿主 SHALL 为实现 `mens-formalwear-store` 提供 `2560×1440` 逻辑 iframe 画布，并按舞台宽高等比缩放，保持居中与 16:9 比例。全屏 MUST 只请求演示舞台，MUST NOT 把作品集标题、返回入口或页头带入全屏；全屏内仍可操作重置、退出与 Escape。

#### Scenario: Render at desktop and mobile outer viewports

- **WHEN** 访客在 `2560×1440` 或 `390×844` 外层视口打开 `mens-formalwear-store` 预览
- **THEN** iframe 真实逻辑宽高保持 `2560×1440`，缩放后的画布居中、无拉伸、无白边且不造成页面级横向溢出
- **AND** 预览控件、返回入口与目录/详情在两种视口下均可操作且文本不重叠裁切

#### Scenario: Enter and exit fullscreen

- **WHEN** 访客点击全屏预览并随后退出或按 Escape
- **THEN** `document.fullscreenElement` 为演示舞台而非 `documentElement`、`.preview-page` 或 iframe
- **AND** 全屏退出后恢复原预览布局且项目/端/iframe hash 路由保留

### Requirement: Scoped ordered reset for menswear front and admin

预览重置 SHALL 使用 versioned `portfolio:preview:reset` / `portfolio:preview:reset-ack` 协议。收到匹配本项目与本端请求时，演示 MUST 先恢复该端领域 seed，再精确清理该端认证/session 存储与内存登录态，随后发送成功 acknowledgement 并重载到未登录初始页；任一清理失败 MUST 返回 `ok: false` 且不伪装成功。

#### Scenario: Reset mutated front session

- **WHEN** 顾客在 C 端登录后加入购物袋、修改地址/偏好或收藏，再执行重置
- **THEN** 前端 seed 恢复且仅 C 端的 token、顾客/认证 key 与内存 Pinia 登录/购物袋状态被清理
- **AND** 重载后停在未登录初始页，重新登录看到初始 seed 而非重置前修改，且管理端与其他项目/作品集 decoy keys 不变

#### Scenario: Reset mutated admin session

- **WHEN** 管理员在管理端登录后修改库存、商品、订单、售后、优惠券或内容，再执行重置
- **THEN** 管理端 seed 恢复且仅管理端的 token、管理员/session key 与内存登录态被清理
- **AND** 重载后停在管理端未登录初始页，重新登录验证修改已消失，C 端与其他项目 decoy keys 不变

#### Scenario: Ignore unrelated or malformed reset messages

- **WHEN** 消息版本、`projectSlug`、`side`、来源 window 或 `requestId` 不匹配
- **THEN** 演示不重置状态、不发送 ack、不重载
- **AND** 演示重置路径不调用整个 origin 的 `localStorage.clear()` 或 `sessionStorage.clear()`

### Requirement: Preview lifecycle and failure hygiene for menswear

两端演示 SHALL 在 mock runtime 安装且 `router.isReady()` 完成后挂载并发送匹配 `previewRequest`/`portfolioProject`/`portfolioSide` 的 ready 消息，加载/路由失败 MUST 报告可恢复的 runtime-error。开发模式与构建后的静态发布模式 MUST 返回各自端真实 HTML 与资源，不得回退到作品集 HTML 或产生 404。

#### Scenario: Wait for first usable frame

- **WHEN** 作品集打开带预览握手参数的 `mens-formalwear-store` iframe
- **THEN** 演示完成初始路由解析、首帧渲染后发送匹配的 `portfolio:preview:ready`
- **AND** 作品集揭开预览遮罩；超时或加载错误显示可重试状态而不是永久空白

#### Scenario: Serve demo artifacts in both modes

- **WHEN** 分别运行根 `npm run dev` 或静态服务访问 `/demos/mens-formalwear-store/{front|admin}/`
- **THEN** 返回对应端的 Vite HTML 和项目专属资源路径，入口资源与图片状态为 200
- **AND** 缺少构建产物或越界路径请求被明确拒绝，不返回作品集 `index.html` 或跨项目文件
