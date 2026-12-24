# Design

## Context

本设计基于对只读源目录 `G:\AiCoding\bs-coding\mens-formalwear-store` 的重新审计，以及对当前任务 worktree（分支 `Hi-NMY/mens-formalwear-store-migrate` 快进至最新 `prd` `4d3d742`）中既有 Wiki 作品集、mock runtime、开发服务器与静态收集工具的实际检查。源项目未被启动修改；本变更不依赖源后端或数据库运行。

### 源项目审计事实

| 领域 | 本次核验事实 | 迁移后果 |
| --- | --- | --- |
| 介绍与完成标记 | `项目介绍.md` 末尾包含独立行 `END` 与 `READY`；内容描述“正装尺码助手”（主推+备选、不自动选码）与“成套搭配收藏留版本、商品看现状”。 | 项目特色与演示必须真实呈现这两个核心能力，不得换成泛化服装商城话术。 |
| 项目基础字段 | `首次生成.md`：项目名 `男士正装独立站`，项目标识 `mens-formalwear-store`，角色 `顾客、运营管理员`，平台 `Web 顾客端、Web 运营管理端`；核心闭环为商品浏览/筛选/详情/搭配 → 购物车/结算/模拟支付 → 发货/模拟物流/确认收货 → 退换货/评价；单品牌自营、仅标准成衣、无小程序/原生 App/多商户/量体定制。 | manifest 的 `slug`、名称、简介、presence、features 必须据此填写；`miniProgram: false`。 |
| 主题色 | `页面要求主题色.md` C 端：暖纸白 `#F8F6F1`、纯白、深海蓝 `#02173E`、亮电蓝 `#01249B`、琥珀橙 `#F99418`、暖灰米 `#ECE9E1` 等；后台：雾灰白 `#F5F7FA`、纯白、炭黑蓝 `#1F2937`、钴蓝 `#2563EB` 等。 | 作品集主题取 C 端 `#F99418` / `#F8F6F1` / `#02173E`；保留两端源视觉，不重新设计主题。 |
| 用户端工程 | `mens-formalwear-store-front`：Vue 3、Vite 6、Vue Router、Pinia、Axios、Tailwind CSS 4、Lucide、GSAP + ScrollTrigger；`src/views` 28 个页面，路由表 30 个条目（含 `/account` 重定向与 catch-all），`src/api` 61 个请求函数；`src/assets/images` 含 7 张真实图片（3 张首页 WebP、2 张商品 WebP、2 张 PNG）。 | 保留 28 个真实页面与路由家族，改为 hash 路由和独立 base；真实图片必须本地化并被实际使用。 |
| 管理端工程 | `mens-formalwear-store-admin`：Vue 3、Vite 6、Vue Router、Pinia、Axios、Element Plus 2.14、ECharts 5/6、Lucide、Sass、unplugin-auto-import/Components；`src/views` 20 个页面，路由表 25 个条目，`src/api` 58 个请求函数。 | 保留密集后台、全套菜单与 20 个页面，不简化为展示型 CRUD；保留 Element Plus 按需引入与 ECharts。 |
| 后端与数据模型 | `mens-formalwear-store-service`：JDK 17、Spring Boot 3.4.1、MyBatis、MySQL 8、Redis/Redisson、JWT、本地文件存储 `/profile/**`；SQL 定义 43+ 张表（SPU/SKU/颜色/尺码/测量项/库存流水/内容/优惠券/订单/支付/物流/售后/退款/评价/管理员/角色/页面/字典/访问统计）。SQL 文件本身说明不含顾客隐私与交易数据。 | mock seed 需覆盖商品、SKU、尺码表、内容、优惠券、顾客、地址、偏好、收藏、购物车、订单、支付、物流、售后、退款、评价、管理员、角色、页面权限、字典、库存流水与访问统计等真实模型；不照搬 MySQL/Redis/Spring。 |
| 本地演示数据（只读参考） | 源环境本机 MySQL 库 `base_bs_mens_formalwear_store` 存在完整活跃演示数据（审计时只读导出到忽略目录 `.oil-ui/db.json`）：6 个商品、17 个 SKU、7 个颜色、12 个有效图集、15 个尺码、3 个优惠券模板与 4 张用户券、2 个顾客、2 个地址、1 个偏好、24 个订单、29 个订单行、22 条支付记录、15 条物流与 54 条物流事件、12 个售后单、8 条退款、8 条售后物流、3 条评价与 2 条回复、5 个管理员、5 个角色、16 个页面权限、29 个字典项、45 条访问统计等。 | 该快照只作为种子与响应结构的事实来源，在迁移构建/运行时完全不连接数据库；`front`/`admin` 各自生成独立 seed 对象，不共享可变引用。 |
| 图片与上传资源 | 源 C 端仅打包 7 张图片；商品/内容/头像/评价/售后图片由后端 `uploads` 与 `/profile/**` 提供。`uploads` 目录实际有 after-sale 19、avatar 20、content 6、product 26、review 20 共 91 个文件（约 1.28 MB）；逐文件核验后，82 个为未被 seed 或其他源文件引用的 1×1 PNG 占位文件，9 个为实质图片（其中 7 个被当前数据库记录引用）。 | 只将两端所需的 9 个实质图片复制到本地静态路径，移除 82 个无引用 1×1 占位文件；种子 URL 重写为演示内路径。禁止保留 `/profile`、`localhost:10086` 或外部 URL；运行期上传能力用 data URL 模拟。 |
| 接口与外部依赖 | 用户端 API 全部为 `/api/customer/**`，管理端为 `/api/admin/**`；Axios 客户端指向 `/api`，源 Vite 代理 `/api`、`/profile` 到 `http://localhost:10086`（后端 context-path `/base`）；登录/续期/验证码/文件上传均经后端。 | 两端保留源 API 路径与响应结构，但改为 Axios `adapter: 'fetch'` 与项目自有 mock handlers；不代理、不请求源后端或外部服务。 |
| 设计交付 | `ui-delivery/manifest.md` 记录 C 端与后台均已 `accepted`；页面清单 `openspec/changes/archive/2026-12-20-mens-formalwear-store/page.md` 定义 C 端 C-P1~C-P28 与后台 B-P1~B-P23。 | 迁移遵循已验收的源视觉与页面范围，不引入新设计方向。 |

### 既有 Wiki 架构约束

- `apps/portfolio/src/data/projects.js` 是集中 manifest；目录、卡片、详情和初始壳层由该配置派生。
- `packages/mock-runtime` 提供 `installMockRuntime`、`installPreviewResetBridge`、`announcePreviewReadyWhenSettled`；项目业务 fixture 不放进该包。
- `tools/dev-workspace.mjs` 按 manifest 准备 mock runtime 和各 demo 端构建并由作品集 Vite 中间件托管 `/demos/*`；`tools/build-workspace.mjs` 把各端 `dist` 收集进根 `dist/demos/<slug>/<side>/`。
- 根 `.gitignore` 忽略 `openspec/` 与 `.oil-ui/`；本任务的 OpenSpec 权威目录在 `G:\AiCoding\orca\VibeCoding_WIKI\mens-formalwear-store-migrate\openspec`，证据目录在同工作树 `.oil-ui/`。
- `pet-toy-store` 与 `furniture-home-store` 均已发布；不得修改其目录、资源或已发布功能。涉及共享 manifest/测试时只做新增项目所需的最小扩展。

## Goals / Non-Goals

**Goals:**

- 把源项目两端真实界面、路由、组件与样式迁入独立 Vite 工作区，尽量保持源交互质量与视觉质感。
- 实现与源 VO/API 结构一致的独立 mock 运行时，使主要业务流（注册/登录、浏览筛选、尺码助手、收藏、购物车、结算、支付、订单、物流、售后、评价、后台管理、看板）真实可操作。
- 让作品集目录/详情/真实封面/iframe 预览/重置/静态发布全部贯通，并通过全部门禁。
- 保证源项目零修改、既有项目零回退、证据可复核。

**Non-Goals:**

- 不启动、端口化、打包或依赖源 Spring Boot/MySQL/Redis/后端测试；不复制 Java 服务代码到运行时。
- 不实现真实支付、短信、物流、地图、对象存储、JWT 安全、真实并发或生产数据库。
- 不共享前端与管理端的可变状态；不跨 iframe 同步库存/订单。
- 不新增 UI/状态/构建/测试框架；不重做视觉方向；不改 `pet-toy-store` 与 `furniture-home-store`。
- 不在本次归档 OpenSpec change；不直接修改/合并 `main`。

## Decisions

### 1. 集中 manifest 与分类

在 `apps/portfolio/src/data/projects.js` 中新增业务小类 `option('mens-formalwear', '男士正装')`，并新增一条 `mens-formalwear-store` 记录，保持现有 `PortfolioProject` 结构与校验：

| 字段 | 取值 |
| --- | --- |
| `slug` | `mens-formalwear-store` |
| `title` | `男士正装独立站` |
| `summary` | `单品牌男士正装独立站，围绕职场通勤、正式会议与婚礼宴请，以结构化尺码表、不自动选码的尺码助手、颜色/尺码 SKU 库存和版本化成套搭配组织选购，覆盖购物车、模拟支付、履约物流、售后退换退款、评价与经营管理。` |
| `cardSummary` | `男士正装独立站，以尺码助手与版本化搭配收藏组织选购。` |
| `updatedAt` | `2026-12-22`（本次作品集记录维护日，不是源项目发布日期） |
| `frameworks` | `['Vue 3','Vite','Pinia','Vue Router','Tailwind CSS','Element Plus','ECharts','GSAP','Spring Boot 3','MyBatis','MySQL 8','Redis']` |
| `features` | `['结构化尺码表与尺码助手','主推/备选选码建议','按场景与多维属性筛选','颜色尺码 SKU 库存','版本化成套搭配收藏','购物车、模拟支付与履约物流','退换货售后与穿着评价','商品、订单、售后、优惠券、内容与经营看板']` |
| `businessCategoryIds` | `['commerce']`（单选大类：电商商城） |
| `businessSubcategoryId` | `mens-formalwear`（单选小类：男士正装） |
| `presence` | `{ front: true, admin: true, miniProgram: false }` |
| `previews.front` | `{ available: true, entryPath: '/demos/mens-formalwear-store/front/', resetSupported: true }` |
| `previews.admin` | `{ available: true, entryPath: '/demos/mens-formalwear-store/admin/', resetSupported: true }` |
| `screenshot` | `/assets/images/projects/mens-formalwear-store.png` |
| `screenshotAlt` | `男士正装独立站真实 C 端首页` |
| `theme` | `{ accent: '#F99418', surface: '#F8F6F1', ink: '#02173E' }` |

封面在 front 应用可运行后，用真实浏览器打开首页并截取 `2560×1440` 首屏（或与现有项目封面比例一致的真实首页截图）写入该路径；不得用 AI 生图或手绘占位图。`catalogOptions.js` 与过滤测试按新子类更新；不改变现有项目的分类。

### 2. 工作区布局与源文件选择

```text
demos/mens-formalwear-store/
  front/
    index.html  jsconfig.json  package.json  vite.config.js  public/
    src/{api,assets,components,composables,data,lib,router,store,styles,utils,views,mock,services}
  admin/
    index.html  jsconfig.json  package.json  vite.config.js  public/
    src/{api,assets,components,router,store,styles,utils,views,mock,services}
```

- 只复制源 `mens-formalwear-store-front` / `mens-formalwear-store-admin` 中运行的 `index.html`、`jsconfig.json`、`public`、`src` 与必要配置；排除 `node_modules`、`dist`、`cache`、`package-lock.json`、编辑器与 QA 输出。
- 两端 package 名分别改为 `@vibe-coding-wiki/mens-formalwear-store-front` / `-admin`，添加 `@vibe-coding-wiki/mock-runtime`；依赖版本对齐根 lockfile 已存在版本，避免引入第二套库。
- 图片：复制 C 端 `src/assets/images/**` 7 张真实图片；把源 `uploads` 中 9 个实质图片复制到两端 `public/media/**` 并按端引用，去除 82 个未被引用的 1×1 占位文件。种子中的 `/profile/...` 统一重写为 `/demos/mens-formalwear-store/front/media/...` 或 `/demos/mens-formalwear-store/admin/media/...`，确保静态与开发模式均解析到本端；不得出现外部或跨端图片路径。

### 3. Vite base、hash 路由与启动壳层

- `vite.config.js` 设置 `base: '/demos/mens-formalwear-store/front/'` 与 `.../admin/`；保留 front 的 Vue + Tailwind 插件，保留 admin 的 Vue + Element Plus `AutoImport`/`Components` 插件；移除 dev proxy、固定端口与 Vue DevTools，沿用现有 `sanitizeStaticNetworkReferences` 插件清理依赖中的 localhost 静态字符串（若需要）。
- 两端 `router/index.js` 改为 `createWebHashHistory()`；路由路径、名称、页面组件、`meta` 与守卫逻辑保留。认证失效跳转改为hash安全路由（如 `router.replace({ path: '/login', query: { redirect: currentHashRoute } })`），外部/非法 redirect 只允许同端站内路径。
- 两端 `main.js` 在创建/挂载应用前调用 `installDemoMockRuntime()`，`router.isReady()` 后再 `app.mount('#app')`，并调用 `announcePreviewReadyWhenSettled({ router, projectSlug: 'mens-formalwear-store', side })`。
- `store/constants.js` 将 `BASE_URL` 保持 `/api`，但 token/session 存储键改为项目与端命名空间：
  - `vibe-coding-wiki:mens-formalwear-store:front:token:v1`
  - `vibe-coding-wiki:mens-formalwear-store:front:session:v1`
  - `vibe-coding-wiki:mens-formalwear-store:admin:token:v1`
  - `vibe-coding-wiki:mens-formalwear-store:admin:session:v1`
  域名 state key 为 `vibe-coding-wiki:mens-formalwear-store:{front|admin}:state:v1`，使用 `sessionStorage` 持久化当前端 mock state（标签页隔离）。
- `utils/http/index.ts` 使用 `adapter: 'fetch'`、`baseURL: '/api'`，保留 `get`/`post`/`pathParams`/FormData 递归构造；响应拦截器按源 `R` 信封判断 `[0,200]` 成功并返回信封，使现有 API 模块的 `.data` 解包不变。认证续期在 mock 中实现 `/auth/sessions/renew`；401 清理命名空间键并 hash 跳转登录。全局 `showMessage` 与页面级 `ElMessage`/toast 遵从源实现，避免重复弹窗。

### 4. 前端 API 映射与 mock 架构

- 保留源 API 模块路径与 61/58 个函数，保持请求参数和路径不变；对应 mock handler 路径按源 controller：
  - front `/api/customer/...`：auth、account/profile/avatar/addresses/preferences/favorites、catalog/products/dictionaries/content、coupons、cart、checkout、orders、payments、afterSales、reviews、files。
  - admin `/api/admin/...`：auth、products、inventory、dictionaries、orders、afterSales、customers、coupons、reviews、content、adminUsers、roles、workbench/dashboard、files。
- 每个 handler 返回与源 `R` 兼容信封：`{ code: 200, success: true, message: '操作成功', data, timestamp: 'yyyy-MM-dd HH:mm:ss', traceID: 'mock-mens-formalwear-store-{front|admin}' }`；失败返回 `status` 与 `code` 为 400/401/403/404/409/500，`success:false`、`data:null`、具体中文 `message`。时间统一 `yyyy-MM-dd HH:mm:ss`，日期 `yyyy-MM-dd`。
- **序列化契约**：JacksonConfig 将 `Long` 与 `BigDecimal` 序列化为字符串，整数枚举为 number，日期时间为上述格式字符串。mock 响应中的 ID 与金额统一用字符串（金额两位小数），分页结构为 `{ pageNum, pageSize, totalSize, totalPages, content }`；请求中的数字 ID 比较统一 `String()`。
- **独立 seed**：`front/src/mock/data.js` 与 `admin/src/mock/data.js` 各自定义全新对象（含独立 ID/数组副本），分别导出 `FRONT_STATE_STORAGE_KEY`/`ADMIN_STATE_STORAGE_KEY` 与演示账号。两侧共享同源初始事实但互不引用；front 的 `createFrontHandlers` 仅处理 `/api/customer/*`，admin 仅处理 `/api/admin/*`。
- **状态模型**：seed 以源表语义组织，至少包含：`dictionaries`、`products`、`colors`、`images`、`scenes`/`content`、`contentProducts`、`productScenes`、`sizes`、`skus`、`measureItems`、`measureValues`、`couponTemplates`、`userCoupons`、`customers`、`addresses`、`preferences`、`preferenceSizes`、`productFavorites`、`outfitFavorites`、`outfitFavoriteItems`、`announcementReads`、`cartItems`、`orders`、`orderItems`、`payments`、`logistics`、`logisticsEvents`、`afterSales`、`afterSaleItems`、`afterSaleEvents`、`refunds`、`afterSaleShipments`、`reviews`、`reviewImages`、`reviewReplies`、`adminUsers`、`roles`、`pages`、`adminUserRoles`、`rolePages`、`stockLogs`、`productVisits` 与递增序号。响应构造器按源 VO 组装视图，不直接把内部表暴露给页面。

### 5. 核心业务规则（mock 内实现）

- **认证**：图形验证码 `demo-captcha` / `DEMO`（附 base64 图示或 SVG data URL）；C 端演示账号 `13800008206` / `Test123456`（昵称 林川，可用映射自源数据），管理端 `admin` / `Admin123456`、`product_ops` / `Admin123456`（及按源角色映射的其他运营账号）；错误验证码返回 400，错误密码/停用账号返回对应业务错误；发短信返回 `mockCode: '123456'` 与冷却/有效期。
- **登录态**：mock 返回 `token`、`expiresAt`（源格式）以及用户/角色/页面；`/renew` 返回新 token；受保护接口校验 `Authorization: Bearer mock-mf-front-*` / `mock-mf-admin-*`。admin 按登录用户的角色页面列表判断 `B-P*` 页面访问，超级管理员拥有全部页面且可访问 `superOnly` 管理员/角色接口。
- **商品与筛选**：公开列表只返回 `status=2`（已上架）且未删除商品；支持 keyword、categoryId、sceneId、colorCategoryId、sizeName、fabricCategoryId、fitId、minPrice、maxPrice、sort（按源前端传值支持 `salesDesc`/`priceAsc`/`priceDesc`/`newest` 等）、pageNum/pageSize；汇总 minPrice、totalStock、skuCount、mainImage、colorValues、sceneNames；详情含颜色图集、尺码推荐范围、SKU、测量项与场景；相似推荐按同场景/同分类优先；`byIds` 保持请求顺序过滤下架。
- **尺码助手**：依据商品的 `sizes` 建议区间（height/weight/suggestedFit）返回最多 2 个尺码（主推与备选），结合所选颜色的可用 SKU 标注库存/售罄并在主推不可售时用有货备选；绝不自动选中 SKU（保持前端行为）。
- **收藏**：商品收藏按 customer+product 唯一；搭配收藏保存来源 content 的 `sourceVersion`、名称、封面、摘要、场景与有序商品快照（`outfitFavoriteItems`），再次读取按商品当前价格/库存/上下架状态映射，可打开仍有效搭配。
- **购物车/结算/订单**：购物车同 SKU 合并、数量与勾选（全选）校验库存与上架状态；结算仅算已勾选有效行，使用地址、可用券（全场/分类/场景互斥）、礼赠、隐藏价格，服务端重算金额（商品金额、优惠、运费 0、应付）；提交订单以 `requestNo` 幂等，生成不可变订单/商品行快照并冻结优惠券；支付以 `requestNo` 幂等，`SUCCESS` 时扣减库存（写库存流水）、核销优惠券、订单转待发货，`FAIL` 保留待支付并写失败支付流水；取消待支付订单释放库存/优惠券，过期券按源规则恢复；确认收货只允许物流在派送中，写物流事件并将订单置完成；保存地址/偏好/资料/头像等状态更新。
- **售后**：按源规则校验订单状态（待发货仅退款；已完成 7 天内退货退款/换货；运输中不可申请）、商品行剩余可申请数量、换货目标 SKU 同商品同价；创建售后/商品行/事件；顾客可在提交寄回运单前取消；管理端审核（同意/拒绝）、确认收货登记可售/不可售数量、模拟退款（SUCCESS/FAIL，失败可重试，成功更新订单退款额/必要时取消订单/恢复库存与优惠券）、换货补发扣减目标 SKU 并追加事件；顾客确认换货收货完成。内部备注 `visibility=2` 不出现在顾客详情。
- **评价**：已完成订单的订单商品行仅可评价一次；提交评分 1–5、内容 10–2000 字、身高体重、版型/尺码反馈与图片；管理员仅首次回复且不可重复/修改；公开评价、商品详情评价与我的评价返回同一数据。
- **管理端**：完整覆盖源 58 个请求函数：验证码/登录/续期/退出、工作台/数据监控（按日期范围计算支付/退款/销量/访问/订单与售后分布/低库存/排行）、商品与 SKU 新增编辑/批量上下架/调价/调库存、库存调整与流水、字典 CRUD/启停/逻辑删除（被引用不可删）、订单查询/详情/发货/物流推进/运单更正、售后审核/收货/退款/换货补发/内部备注、顾客列表/详情/编辑/启停、优惠券模板与定向发放/用户券分页、评价分页/回复、首页/场景/搭配/公告内容查询保存上下线、管理员账号与角色/页面权限（superOnly）、本地文件上传（模拟）。
- **内容与版本**：搭配保存时 `publish_version` 递增；旧收藏仍保存旧版本快照，在线搭配读取当前有效版本。
- **上传**：`multipart/form-data` 由 mock 读取；支持 `image/jpeg|png|webp` 且 ≤512KB 的浏览器模拟 data URL，超限/类型不支持返回占位与说明（不伪造成功上传）。不支持的对象存储访问一律本地化。

### 6. 存储隔离与重置协议

- 两端 `src/mock/index.js` 在安装 runtime 时传入本端 seed、handlers、`sessionStorage` 与 `persistenceKey`，并用 `installPreviewResetBridge({ runtime, projectSlug: 'mens-formalwear-store', side, target, clearSession, reloadOnReset: true })` 注册重置桥。
- `clearSession` 必须依次：清 Pinia 内存态（C 端 auth/cart，管理端 auth）→ 删除本端 token/session localStorage 键与 sessionStorage 镜像键；**禁止** `localStorage.clear()`、`sessionStorage.clear()` 或删除其他项目/其他端键。
- 重置顺序固定：`runtime.reset()`（恢复领域 seed 并立即 persistence）→ `clearSession()` → 发送 `portfolio:preview:reset-ack`（version=1、匹配 requestId/projectSlug/side、`ok:true`）→ reload 到未登录初始路由。若 seed 或清理抛出异常，返回 `ok:false` 与可读 message，且不 reload。
- 为便于单元/浏览器测试，front 与管理端分别导出 `clearFrontPreviewSession` / `clearAdminPreviewSession` 与 `createDemoSeed` / handler factories；`installDemoMockRuntime` 返回 `{ runtime, bridge }`。

### 7. 预览宿主兼容性

- 预览宿主已有 `2560×1440` 逻辑 iframe、等比缩放、仅舞台全屏、sandbox 无 popup 与 reset 控件；本变更原则上只新增 manifest 记录，不修改宿主核心行为，除非测试暴露真实缺陷。
- 新增端必须继承 `announcePreviewReadyWhenSettled` 的 `previewRequest` 握手参数；由于使用 hash 路由，query 参数保留在入口 URL 的 search 中，hash 内路由变化不影响握手。
- `PreviewView`、`DemoPreview` 通过 manifest 的 `entryPath` 对齐；项目详情页通过集中数据自动显示新项目与双端入口。

### 8. 开发与静态交付

- 根 `tools/dev-workspace.mjs` 已按 manifest 遍历已发布端；新增 project 后会自动构建 `@vibe-coding-wiki/mens-formalwear-store-front`/`admin` 并映射 `/demos/mens-formalwear-store/{front|admin}/`。若测试发现硬编码列表或数量假设，改为 manifest 驱动并更新准确集合断言，不写项目分支。
- 根 `tools/build-workspace.mjs` 已按 manifest 收集 `demos/<slug>/<side>/dist` 至 `dist/demos/<slug>/<side>/`；验证 `dist` 中新增两个入口且 pet/furniture 不受影响。
- Cloudflare 契约保持 `npm run build` 与 `dist`；`package-lock.json` 只增加两个 workspace 链接及必要依赖解析。

### 9. 验收与证据

- **单元/契约定向测试**：
  - `tests/mens-formalwear-store-mock.test.js`：handler 数量和唯一性、API 路径覆盖（61 front / 58 admin）、独立 runtime、认证/验证码、商品/筛选/详情/尺码建议、收藏快照、购物车→结算→支付→订单→物流→确认收货、售后/退款/评价、库存/商品/内容/优惠券/角色/看板等状态与冲突路径、handler 安装顺序与 reset。
  - `tests/mens-formalwear-store-auth-scope.test.js`：token/session/state key 按项目与端隔离，不与 pet/furniture/portfolio 冲突，无跨端读写。
  - `tests/mens-formalwear-store-preview-source.test.js`：两端 `vite.config` base、`createWebHashHistory`、mock 安装、preview-ready 参数、mock runtime 依赖、无 `target="_blank"`/`window.open`、无 `/profile` 源后端代理/外部 URL、图片本地化。
  - 更新 `tests/portfolio-project-config.test.js`、`manifest-validation.test.js`、`dev-workspace.test.js`、`build-workspace.test.js`、`portfolio-filter-options.test.js`、`router.test.js`、`preview-host.test.js`（仅项目集合/分类期望与入口集合），保持原断言不变并增加新项目。
- **真实浏览器**：新增 `tests/browser/dev-mens-formalwear-store.spec.js`、`static-mens-formalwear-store.spec.js` 及项目 helper，覆盖作品集目录/详情/搜索/分类/真实封面、双端 iframe 进入、加载与 ready、网络/console/坏图/4xx/5xx、关键导航、主要 mock 读写流程、窄屏无横向溢出、舞台几何/缩放/全屏目标、双端登录→修改→reset→重新登录验证 seed、decoy keys 保留；分别在 `2560×1440` 与 `390×844`、开发与静态模式运行。
- **Oil UI / Motion**：迁移保留源视觉，不重新设计；对真实 running 页面截取桌面/移动代表性页面并目视检查；对首页 GSAP 入场/滚动、移动导航、商品筛选抽屉、认证/Toast 反馈、管理端弹窗/抽屉/表格与 `prefers-reduced-motion` 运行 `motion_check.mjs --audit` 与 10× 逐帧检查；硬错误清零并查看生成 PNG，证据保存在 `.oil-ui/` 不提交。
- **发布**：所有门禁通过后最终审视 diff → 提交并推送 `Hi-NMY/mens-formalwear-store-migrate` → 非 force 合并/推送 `test` → 非 force 合并/推送 `prd`；核对 change/test/prd 本地与远端 SHA、`test`/`prd` 树一致、`main` SHA 保持 `3f8a417...`、工作区 clean；不归档 OpenSpec change。

## Risks / Trade-offs

| 风险 | 缓解 |
| --- | --- |
| 源工程规模大（61+58 个 API 函数、28+20 个页面、43 张表模型），手写 mock 易漏字段或返回类型不一致 | 以源 VO/DTO、源 controller/service 和只读数据库快照为契约，先建归一化 seed 与公共响应构造器；按域实现并写契约测试；浏览器逐页打点发现字段偏差。 |
| Jackson 将 `Long`/`BigDecimal` 序列化为字符串，若 mock 返回 number 会导致页面类型比较/显示差异 | 统一 mock 序列化层把 ID/金额输出为字符串、日期时间按源格式；测试断言关键响应字段类型与分页结构。 |
| 前端与管理端独立 seed 可能出现一端修改后另一端看不到变化 | 按 Wiki 预览约定接受并明确这是独立端演示；在 README/验收报告说明，不假装共享后端；两端各自 reset 恢复本端 seed。 |
| 源 `uploads` 含 82 个无引用 1×1 占位文件 | 不把占位文件带入 Git 或构建产物；只复制 9 个实质图片（7 个被 seed 引用），保持本地路径与前端 lazy/loading 状态；构建后检查所有引用图片 200 与无坏图。 |
| 源页面中含有 `target="_blank"`、`window.location.replace`、`/profile`、`localhost:10086` 等非 iframe 友好实现 | 迁移时逐项扫描并改造成 hash 域内跳转/本地路径；增加 source-boundary 与浏览器 popup/network 断言；不回退放宽 sandbox。 |
| 首页 GSAP ScrollTrigger 与路由切换在 iframe/缩放舞台下出现闪屏、白边或滚动闪灭 | 保留源动效但用 `oil-motion-effect` 真实逐帧与 reduced-motion 检查；若发现真实硬伤，优先修正生命周期/清理与 reduced-motion，不无故删减质感动效。 |
| 既有测试对项目集合/路由数量写死，修改测试可能降低保护力 | 只更新准确的预期集合与数量，保留原有安全断言；新增项目断言覆盖 exact entry path、reset、sandbox，不删除既有用例。 |
| 发布分支可能有既有未提交/他人工作 | 当前 worktree 干净且基于最新 `prd`；提交前 `git status` 与完整 diff 审查，仅暂存本任务文件；不使用 reset/force，冲突时按协调者要求解决并复验。 |

## Migration Plan

1. 以当前 worktree 与最新 `prd` 为基线完成 OpenSpec 四类 artifacts 并通过 strict validation（实施前已完成/复核）。
2. 更新集中 manifest/分类与真实封面；同步更新项目配置/筛选/manifest 测试。
3. 复制源 front/admin 到 `demos/mens-formalwear-store/{front,admin}` 并完成静态壳层、base/hash、Axios fetch adapter、命名空间存储与启动/ready 接线；复制真实图片并重写资源 URL。
4. 生成并校验两端独立 seed；实现 handlers、公共响应/分页/鉴权/上传 helpers 与各业务域状态机；每完成一域即运行对应契约测试并更新 tasks checkbox。
5. 接入 reset bridge，补全 auth/storage/reset/source-boundary 定向测试；运行两端独立构建与根 dev/build 工具测试。
6. 在真实开发服务器与静态服务器上执行桌面/移动浏览器矩阵、逐帧动效验收与视觉目检；把所有证据写入 `.oil-ui/`。
7. 运行全部门禁（定向、完整 `npm test`、`npm run build`、`openspec validate --strict`、`git diff --check`），审查 diff，形成发布提交并按 `change → test → prd` 发布；核对 SHA/树/`main` 与干净工作区，最终通过 `worker_done` 汇报。

回滚策略：实施前保持 clean baseline；若迁移中发现契约不符，可在当前分支通过可审阅提交回退本任务变更（不回退既有项目/用户改动）。发布后如需回滚，按发布合并提交做 revert，不 rewrite/force。
