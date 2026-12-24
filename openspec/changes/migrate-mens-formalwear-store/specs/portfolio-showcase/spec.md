# Spec Delta

## ADDED Requirements

### Requirement: Menswear business subcategory and single classification

集中项目配置 SHALL 新增一个稳定的男士正装业务小类（`mens-formalwear` / 男士正装），并把 `mens-formalwear-store` 归入单一业务大类 `commerce` 与该单一业务小类。目录筛选、项目卡片、详情页的业务标签 MUST 由集中配置派生，不得在组件内硬编码项目专属分类。

#### Scenario: Filter menswear projects

- **WHEN** 访客在项目目录选择业务大类“电商商城”或业务小类“男士正装”
- **THEN** `mens-formalwear-store` 出现在筛选结果中，因为其记录使用 `commerce` 与 `mens-formalwear`
- **AND** 清除筛选后恢复完整项目集合，其他已发布项目的分类保持不变

#### Scenario: Display single category and subcategory

- **WHEN** 访客查看 `mens-formalwear-store` 的项目卡片或详情
- **THEN** 该记录只声明一个大类“电商商城”和一个小类“男士正装”
- **AND** 不把该项目错误归入家具零售、家纺零售、宠物零售、运动零售、旅游装备或其他现有小类

### Requirement: Source-grounded mens-formalwear project record

集中 manifest SHALL 包含且仅包含一条 `mens-formalwear-store` 记录。显示事实 MUST 来自已核验的源项目：源项目名“男士正装独立站”、稳定标识 `mens-formalwear-store`、角色（顾客、运营管理员）、平台（Web 顾客端、Web 运营管理端）、业务闭环、框架、特色功能、端支持、主题色与真实封面；`updatedAt` MUST 表示本次作品集记录维护日，而不是虚构的源项目发布日期。

#### Scenario: Inspect catalog card and case detail

- **WHEN** 访客打开 `mens-formalwear-store` 的目录卡片与详情页
- **THEN** 显示名称“男士正装独立站”、简介、技术框架、特色功能、Web C 端/管理端支持状态、更新日期与业务标签
- **AND** 简介准确描述男士标准成衣、尺码助手、成套搭配版本化收藏、购物车/结算/模拟支付、订单物流、售后评价及后台经营管理，不添加源项目不存在的功能

#### Scenario: Inspect technology and feature evidence

- **WHEN** 访客查看该项目的技术框架与特色功能
- **THEN** 技术栈可标识源项目使用的 Vue 3、Vite、Pinia、Vue Router、Tailwind CSS、Element Plus、ECharts、GSAP 及源后端基线 Spring Boot 3、MyBatis、MySQL 8、Redis
- **AND** 特色功能覆盖尺码助手与结构化尺码表、按场景/多维属性筛选、颜色尺码 SKU 库存、成套搭配与版本化收藏、模拟支付与履约售后、商品/库存/订单/内容/优惠券/评价/经营看板

#### Scenario: Disclose online mock boundary

- **WHEN** 访客查看项目详情或预览入口
- **THEN** 页面明确说明在线演示使用前端 mock 数据，源项目的 Spring Boot/MySQL/Redis 与支付/短信/物流仅为原始架构或模拟能力
- **AND** 不将在线演示描述为连接真实后端、数据库或第三方服务

### Requirement: Real cover and theme for mens-formalwear

`mens-formalwear-store` 的截图字段 MUST 指向 `/assets/images/projects/mens-formalwear-store.png`，该文件 MUST 由真实运行页面的截图生成（桌面 `2560×1440` 首页或等效真实页面捕获），不得使用生成式占位图或伪造 UI。主题色 MUST 来自源项目 `页面要求主题色.md` 的 C 端主色。

#### Scenario: Render the project cover

- **WHEN** 目录卡片、初始壳层或项目详情使用项目封面
- **THEN** 图片路径解析为 `/assets/images/projects/mens-formalwear-store.png` 且加载成功
- **AND** 截图内容可识别出源项目的“正式 / 男士正装”首页、真实品牌排版与暖白/深海蓝/琥珀橙主题

#### Scenario: Use source theme values

- **WHEN** 作品集为该记录应用主题色
- **THEN** `accent` 使用源主题琥珀橙 `#F99418`，`surface` 使用暖纸白 `#F8F6F1`，`ink` 使用深海蓝 `#02173E`
- **AND** 颜色值与源项目主题说明一致，不另造项目品牌色

### Requirement: Published mens-formalwear preview entries

`mens-formalwear-store` 记录 SHALL 将用户端与管理端预览声明为 available 且支持 reset，入口 MUST 分别指向 `/preview/mens-formalwear-store/front` 与 `/preview/mens-formalwear-store/admin`，iframe 入口路径 MUST 为 `/demos/mens-formalwear-store/front/` 与 `/demos/mens-formalwear-store/admin/`。端存在状态 MUST 独立维护，不得由预览可用性推断。

#### Scenario: Open each menswear side from project case

- **WHEN** 访客点击用户端或管理端入口
- **THEN** 预览路由打开 `/preview/mens-formalwear-store/{front|admin}`，iframe 加载对应 `/demos/mens-formalwear-store/{front|admin}/`
- **AND** 既有 `pet-toy-store` 与 `furniture-home-store` 的已发布入口保持不变且仍可打开

#### Scenario: Search and filter catalog

- **WHEN** 访客搜索“男士正装”“正装”或筛选有 C 端/管理端演示的项目
- **THEN** `mens-formalwear-store` 在结果中只出现一次，且其 C 端与管理端可用标记与 manifest 一致
- **AND** 不出现源项目未发布的其他端类型
