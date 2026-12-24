# Spec Delta

## Purpose

为作品集提供忠于源项目的 `男士正装独立站` 用户端与管理端可操作演示，使正装选品、尺码辅助、成套搭配、交易履约、售后评价和经营管理能够在浏览器内离线走通，并明确线上演示只使用项目自有的前端 mock 数据。

## ADDED Requirements

### Requirement: Source-grounded two-sided demonstration

作品集 SHALL 发布 `mens-formalwear-store` 的独立 `front` 与 `admin` 演示。两端可见范围、名称与术语 MUST 来源于已审计的源项目；线上演示 MUST NOT 宣称存在运行中的 Spring Boot、MySQL、Redis、支付、短信、物流或文件存储服务。

#### Scenario: Open each published side

- **WHEN** 访客打开 `mens-formalwear-store` 的用户端或管理端预览
- **THEN** 对应独立应用从其 `/demos/mens-formalwear-store/{front|admin}/` 命名空间加载
- **AND** 初始路由识别所在端且不会加载另一端的应用

#### Scenario: Read source-backed scope

- **WHEN** 访客阅读项目详情或操作任一端演示
- **THEN** 展示的业务范围与源项目已核验的顾客端、管理端及后端基线一致
- **AND** 不引入源项目不存在的小程序、原生 App、多商户、量体定制、积分会员或真实第三方服务

### Requirement: Independent hash-routed application shell

两端 MUST 各自作为独立 Vue/Vite 应用构建，使用项目专属 `base` 与 hash 路由。站内导航、刷新与错误页 MUST 留在所在端的 iframe 内，且 MUST NOT 使用 `target="_blank"`、`window.open` 或新增 popup sandbox 权限。

#### Scenario: Navigate inside a demonstration

- **WHEN** 访客点击商品、场景、购物袋、订单、售后、商品管理、库存或管理菜单等站内入口
- **THEN** 目标地址为当前端 iframe 的 hash 路由
- **AND** iframe 数量、作品集宿主 URL 与当前选中的项目保持不变

#### Scenario: Refresh a direct hash route

- **WHEN** 浏览器在开发模式或静态发布模式下刷新受支持的 `mens-formalwear-store` hash 路由
- **THEN** 同一端应用与该路由从已声明的 base 重新渲染
- **AND** 脚本、样式与图片不会请求其他项目命名空间或外部文件服务

### Requirement: Consumer catalog, size guidance, and outfit decisions

用户端演示 SHALL 提供源项目的首页、品牌理念、商品列表、商品详情、场景专题、成套搭配、优惠券中心与公告中心。用户 MUST 能按分类、场景、颜色、尺码、面料、版型、价格与关键词查询或筛选商品，查看 SKU 价格库存、颜色图集、结构化尺码表与测量项，使用给出一主一备建议的尺码助手，以及浏览并收藏带来源版本的成套搭配。

#### Scenario: Discover and inspect a suit

- **WHEN** 顾客在商品列表搜索、筛选、排序或切换分页后打开一件在售商品
- **THEN** 结果与所选条件一致，详情展示当前商品的颜色、尺码、SKU 价格库存、面料、洗护、测量项与当前有效搭配
- **AND** 已下架或不存在商品的入口返回可恢复的不可用状态

#### Scenario: Use the size assistant

- **WHEN** 顾客在商品详情输入身高、体重与穿着偏好并获得建议
- **THEN** 尺码助手最多给出一个主要建议与一个备选，并标注当前颜色的库存或售罄情况
- **AND** 建议不会自动选中尺码或 SKU，顾客仍需自行点选后才能收藏或加入购物袋

#### Scenario: Favorite an outfit across later catalog edits

- **WHEN** 顾客收藏一套搭配后管理员将其改版
- **THEN** 原收藏继续保留收藏时的名称、封面、说明、场景与商品顺序快照
- **AND** 再次打开收藏时读取商品当前价格、库存与可售状态，并仅对仍有效的搭配提供在线版本入口

### Requirement: Consumer account and purchase flow

用户端演示 SHALL 支持图形验证码、短信验证码提示、注册、登录、找回密码、会话续期、退出、个人资料与头像、地址簿、正装偏好、商品收藏、搭配收藏、购物车、结算预览、优惠券、礼赠与隐藏价格、提交订单、模拟支付、取消订单、订单列表与详情、模拟物流和确认收货。

#### Scenario: Complete an authenticated purchase

- **WHEN** 顾客登录后选择可售 SKU，调整购物车数量并勾选，选择收货地址、可用优惠券与礼赠配置，提交订单并明确选择模拟支付成功
- **THEN** 订单、支付记录、库存、优惠券状态与购物车行一致更新
- **AND** 全过程仅通过本地 mock handler 完成，不调用真实支付、短信或物流服务

#### Scenario: Handle payment failure and retry

- **WHEN** 顾客提交模拟支付失败
- **THEN** 订单保持待支付与已锁定的可支付状态，并记录可读的失败流水
- **AND** 顾客可重试支付；成功与失败的重复请求 MUST 保持幂等且不会重复扣减库存或生成退款

#### Scenario: Enforce authentication and ownership

- **WHEN** 未登录访客访问需登录的用户端路由，或顾客访问他人的订单、地址、收藏与售后
- **THEN** 未登录访问跳转到该端登录页且仅接受安全的站内回跳地址
- **AND** 越权请求返回可读的 401/403/404 错误且不泄露其他顾客数据

### Requirement: Fulfillment, after-sales, and reviews

用户端与管理端 SHALL 覆盖一单一包裹的模拟履约、确认收货、按订单商品行发起售后、取消售后、寄回运单、换货补发、退款失败重试与评价流程。售后类型 MUST 遵循待发货仅退款、完成后限期内退货退款或换货、换货须选择同商品有效目标 SKU 的规则。

#### Scenario: Progress an order to completion

- **WHEN** 管理员对已支付待发货订单选择快递公司并录入运单号，随后仅按合法顺序推进模拟物流至派送中
- **THEN** 管理员端与顾客端分别展示订单、物流与时间线的最新状态
- **AND** 管理员不能越过顾客操作生成已签收或完成状态，顾客可在派送中确认收货

#### Scenario: Process a return or exchange

- **WHEN** 顾客在符合条件的订单商品行上发起售后并提交退货凭证，管理员审核、登记验收数量、模拟退款失败后重试或安排换货补发
- **THEN** 售后状态、商品行数量、退款流水、库存回库或目标 SKU 扣减与只追加时间线保持一致
- **AND** 非法状态、超额数量、重复进行中的商品行或不允许的取消操作返回 409 冲突且不修改状态

#### Scenario: Submit a review and official reply

- **WHEN** 顾客对已完成订单的合格商品行提交评分、内容、尺码建议、版型感受、身高体重与可选图片，管理员首次回复
- **THEN** 商品公开评价与我的评价显示同一评价及回复
- **AND** 同一订单商品行不能重复评价，官方回复不能重复提交或修改

### Requirement: Admin operations and analytics

管理端演示 SHALL 保留登录与图形验证码、工作台、数据监控、管理员账号、角色及页面权限、商品与 SKU/颜色/尺码/测量项、库存与流水、业务字典、订单与物流、售后、顾客、优惠券、评价及首页/场景/搭配/公告内容管理。管理员账号与角色权限 MUST 仅对超级管理员开放；无权限页面保留原 URL 并展示 403。

#### Scenario: Maintain catalog and inventory

- **WHEN** 有权限的管理员新增或编辑商品、颜色、尺码、SKU、测量项、图集、内容或上下架状态
- **THEN** 后续管理端读取反映修改，公开商品与 SKU 的可见性和价格库存规则保持有效
- **AND** 被分类、内容或订单引用的数据不能被不安全的删除破坏；库存调整不得低于已锁定或已占用数量，并写入前后值不可变的库存流水

#### Scenario: Attempt super-only access

- **WHEN** 非超级管理员访问管理员账号或角色权限页面
- **THEN** 路由守卫保持当前业务 URL 并展示 403 状态
- **AND** 对相关管理员接口的请求返回 403 而不是泄露数据

#### Scenario: Review operations metrics

- **WHEN** 管理员查看工作台或按时间范围查询数据监控
- **THEN** 待发货、待处理售后、低库存、有效公告、支付金额、支付销量、退款、净收款、商品访问、订单状态、销量排行与售后状态由当前 mock 记录按源项目定义计算
- **AND** 后续退款不会改写历史支付日期与支付收入口径

### Requirement: Project-owned mock runtime and isolated persistence

两端 MUST 通过共享 `@vibe-coding-wiki/mock-runtime` 安装各自项目自有的 seed、handlers、持久化 key 与认证存储 key。前端与管理端数据 MUST 相互独立；不得把本项目 fixture 写入通用 mock runtime 或其他项目命名空间，也不得使用 `localStorage.clear()` 或 `sessionStorage.clear()`。

#### Scenario: Persist and reload one side

- **WHEN** 某一端修改了受支持的业务状态并刷新
- **THEN** 只在该端自己的项目与端命名空间下恢复修改后的状态
- **AND** 另一端、`pet-toy-store`、`furniture-home-store`、作品集设置与无关 storage key 保持不变

#### Scenario: Install both runtimes in contract tests

- **WHEN** 契约测试以任一顺序安装前端与管理端 handlers
- **THEN** 每个运行时只响应本项目本端的 `/api/customer/*` 或 `/api/admin/*` 路径并返回源项目兼容的响应信封
- **AND** 卸载或重置其中一个运行时不会改变另一个运行时的 seed 对象

### Requirement: Local mock assets and explicit capability boundaries

演示 MUST 使用本地化的源项目真实图片与资源，包括首页、品牌理念、场景、商品和种子数据引用的图片。种子中的 `/profile/**`、本地后端地址与外部网络 URL MUST 被替换为演示内静态路径或受控本地资源；上传能力仅接受受限大小的本地图片并以 data URL 或明确占位反馈模拟。

#### Scenario: Render seeded images without source services

- **WHEN** 任一端渲染商品、场景、搭配、内容、头像、售后或评价图片
- **THEN** 所有图片来自该端打包资源或本地 mock 状态，且不产生 `/profile`、`localhost:10086` 或外部域名请求
- **AND** 真实图片 404、加载失败或上传类型/大小不受支持时展示可见的降级反馈，不伪造后端上传成功

#### Scenario: Exercise unsupported upload

- **WHEN** 管理员、顾客或评价者在支持的上传控件选择超出限制或不受支持的图片
- **THEN** 演示返回明确的本地校验/占位提示且不向真实文件服务发送请求
- **AND** 受支持的小图可预览并在当前端 mock 状态中持久化
