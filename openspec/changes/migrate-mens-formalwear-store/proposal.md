# Proposal

## Why

`mens-formalwear-store` 是一个已完成的男士正装双边工程：C 端覆盖商品与尺码决策、成套搭配、购物车、模拟支付、履约、售后和评价，管理端覆盖商品、库存、订单、售后、优惠券、内容、评价、管理员与经营看板。它目前仍停留在 `G:\AiCoding\bs-coding\mens-formalwear-store` 的独立 Spring Boot/Vue 工程中，尚未按 Wiki 既有架构成为可预览、可重置、可静态发布的 `front`/`admin` 作品集演示。

本变更只迁移已核验的真实项目能力到 `demos/mens-formalwear-store/front` 与 `demos/mens-formalwear-store/admin`，以项目自有的独立 mock seed、storage key 与 handlers 替代原后端、数据库、Redis、支付/物流/短信和 `/profile` 文件服务，并把它登记进集中项目配置、目录、详情、manifest 与真实封面。

## What Changes

- 在集中项目配置中新增 `mens-formalwear-store` 项目记录、业务分类 `commerce` 与新的男士正装小类，登记项目名称、稳定标识、介绍、更新日期、框架、特色功能、端支持、可用预览入口、主题色和真实首页封面截图。
- 新增两个独立 Vite 应用：`demos/mens-formalwear-store/front` 保留 28 个用户端页面与 61 个 API 函数对应的操作能力；`demos/mens-formalwear-store/admin` 保留 20 个管理端页面与 58 个 API 函数对应的操作能力。两端使用 hash 路由、项目专属 `base`、独立构建和本地化资源。
- 将两侧业务接口迁入各自 `src/mock` 的独立 seed、storage key 与 handlers，并接入共享 `packages/mock-runtime`。覆盖认证、验证码、顾客资料/地址/偏好/收藏、商品与 SKU、尺码表与选码建议、场景/搭配/公告/优惠券、购物车、结算、订单、模拟支付、物流、确认收货、售后退换退款、评价、管理端商品/库存/订单/售后/优惠券/内容/评价/管理员/角色与经营看板。
- 使用源项目真实产品、首页、场景与上传图片并本地化到演示静态资源，不保留 `/profile`、`localhost:10086` 或任何外部网络依赖；上传类能力在浏览器内以受限 data URL 或本地占位提示模拟。
- 接入既有预览协议：`preview-ready` 握手、`2560×1440` 逻辑舞台与等比缩放、仅舞台全屏、hash 域内导航、无 popup sandbox 放宽；重置先恢复当前项目/当前端 seed，再精确清理该端 auth/session 与内存登录态，发送 versioned ack 并回到未登录初始页。
- 增加项目配置、manifest、mock 契约、认证隔离、reset 顺序、资源本地化、源边界与开发/静态浏览器回归；执行 Oil Motion 实机逐帧检查并把证据保存在忽略的 `.oil-ui/`，不提交证据产物。

## Capabilities

### New Capabilities

- `mens-formalwear-store-demo`: 忠于源项目的男士正装独立站 C 端与管理端可操作演示，包括页面/路由、独立 mock seed 与 handlers、业务状态流转、本地图片资源和明确的能力边界。
- `demo-migration-assurance`: 外部项目迁入作品集的可追溯证据、只读源边界、自动化与真实浏览器/动效验收，以及非破坏性发布契约。

### Modified Capabilities

- `portfolio-showcase`: 新增 `mens-formalwear-store` 的集中记录、男士正装业务小类、单选大类/小类、技术/特色/端支持字段、真实封面与双端已发布入口。
- `demo-preview`: 对 `mens-formalwear-store` 明确 iframe hash 路由、预览舞台几何与仅舞台全屏、无 popup 权限、双端登录态精确清理与 seed 恢复兼容。
- `static-delivery`: 确保 `mens-formalwear-store` 两端由根开发流程准备、由根 `npm run build` 收集到同一 `dist`，并遵循变更分支 → `test` → `prd` 的发布链路。

## Impact

- 集中配置与资源：`apps/portfolio/src/data/projects.js`、`apps/portfolio/src/data/catalogOptions.js`（若需要引用新分类）、`apps/portfolio/public/assets/images/projects/mens-formalwear-store.png`；封面必须由真实运行页面截图生成，不得伪造。
- 新应用：`demos/mens-formalwear-store/front`、`demos/mens-formalwear-store/admin`，包含源应用页面/组件/样式/API 封装及各自 `src/mock` 的独立 seed、handlers 与索引文件。
- 复用现有通用工具：`packages/mock-runtime` 仅作为通用运行时，不写入本项目业务 fixture；根 `tools/*` 与 `tests/browser/*` 仅在 manifest 驱动或项目集合确实变化时最小更新。
- 依赖与锁文件：仅新增两个 workspace 的 package 链接与必要依赖；使用根 lockfile 已解析的 Vue/Vite/Router/Pinia/Axios/Tailwind/Element Plus/ECharts/GSAP/Lucide 等版本。
- 测试：新增 `mens-formalwear-store` mock、auth scope、preview source、config/manifest/build/dev 断言与开发/静态浏览器覆盖；现有项目（`pet-toy-store`、`furniture-home-store`）的代码和已发布内容不修改、不回退。
- 不在本次迁移：不启动或依赖源 Spring Boot/MySQL/Redis 服务，不接入真实支付、退款、短信、物流、地图或对象存储，不重新设计源项目视觉，不新增 popup sandbox 权限，不归档 OpenSpec change。
