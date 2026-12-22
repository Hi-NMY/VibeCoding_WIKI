export const PORTFOLIO_CONFIG_VERSION = 1

export const PORTFOLIO_MOCK_NOTICE =
  '线上演示仅使用前端 mock 数据，不代表原项目已接入真实后端、数据库、支付、物流或存储服务。'

/**
 * @typedef {'commerce' | 'marketplace' | 'community' | 'brand-factory' | 'installation' | 'outdoor-commerce'} BusinessCategoryId
 * @typedef {'outdoor-camping' | 'cultural-creative' | 'furniture-retail' | 'home-textile' | 'pet-retail' | 'smart-home' | 'sports-retail' | 'travel-gear'} BusinessSubcategoryId
 * @typedef {'front' | 'admin' | 'miniProgram'} PresenceId
 * @typedef {'front' | 'admin'} PreviewSideId
 */

/**
 * @typedef {Object} PortfolioOption
 * @property {string} id
 * @property {string} label
 */

/**
 * @typedef {Object} PreviewPublication
 * @property {boolean} available
 * @property {string | null} entryPath
 * @property {boolean} resetSupported
 */

/**
 * @typedef {Object} PortfolioProject
 * @property {string} slug
 * @property {string} title
 * @property {string} summary
 * @property {string} cardSummary
 * @property {string} updatedAt
 * @property {string[]} frameworks
 * @property {string[]} features
 * @property {BusinessCategoryId[]} businessCategoryIds
 * @property {BusinessSubcategoryId} businessSubcategoryId
 * @property {{ front: boolean, admin: boolean, miniProgram: boolean }} presence
 * @property {{ front: PreviewPublication, admin: PreviewPublication }} previews
 * @property {string} screenshot
 * @property {string} screenshotAlt
 * @property {{ accent: string, surface: string, ink: string }} theme
 */

/**
 * @typedef {Object} PortfolioProjectConfig
 * @property {1} version
 * @property {string} mockNotice
 * @property {ReadonlyArray<PortfolioOption>} businessCategories
 * @property {ReadonlyArray<PortfolioOption>} businessSubcategories
 * @property {ReadonlyArray<PortfolioOption>} presenceOptions
 * @property {ReadonlyArray<PortfolioProject>} projects
 */

function option(id, label) {
  return Object.freeze({ id, label })
}

function unavailablePreview() {
  return {
    available: false,
    entryPath: null,
    resetSupported: false,
  }
}

export const BUSINESS_CATEGORIES = Object.freeze([
  option('commerce', '电商商城'),
  option('marketplace', '多商家电商'),
  option('community', '社区'),
  option('brand-factory', '品牌工厂'),
  option('installation', '安装服务'),
  option('outdoor-commerce', '户外电商'),
])

export const BUSINESS_SUBCATEGORIES = Object.freeze([
  option('outdoor-camping', '户外露营'),
  option('cultural-creative', '文化创意'),
  option('furniture-retail', '家具零售'),
  option('home-textile', '家纺零售'),
  option('mens-formalwear', '男士正装'),
  option('pet-retail', '宠物零售'),
  option('smart-home', '智能家居'),
  option('sports-retail', '运动零售'),
  option('travel-gear', '旅游装备'),
])

export const PRESENCE_OPTIONS = Object.freeze([
  option('front', 'C端'),
  option('admin', '管理后台'),
  option('miniProgram', '小程序'),
])

export const PORTFOLIO_CONFIG = Object.freeze({
  version: PORTFOLIO_CONFIG_VERSION,
  mockNotice: PORTFOLIO_MOCK_NOTICE,
  businessCategories: BUSINESS_CATEGORIES,
  businessSubcategories: BUSINESS_SUBCATEGORIES,
  presenceOptions: PRESENCE_OPTIONS,
  projects: Object.freeze([
    {
      slug: 'camping-gear-marketplace',
      title: '露营装备商城系统',
      summary:
        '连接用户选购、商家履约与平台治理，覆盖多 SKU 商品、跨店结算、按商家拆单、模拟支付物流、售后仲裁和露营社区。',
      cardSummary: '户外露营装备商城，覆盖多商家交易、履约与社区。',
      updatedAt: '2026-12-12',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Pinia',
        'Element Plus',
        'MyBatis',
        'MySQL 8',
      ]),
      features: Object.freeze([
        '多 SKU 商品',
        '跨店结算',
        '按商家拆单',
        '模拟支付物流',
        '售后仲裁',
        '露营社区',
      ]),
      businessCategoryIds: Object.freeze(['marketplace', 'community']),
      businessSubcategoryId: 'outdoor-camping',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/camping-gear-marketplace.png',
      screenshotAlt: '山野装备库真实 C 端首页',
      theme: Object.freeze({ accent: '#D4A72C', surface: '#F3F2EE', ink: '#24281F' }),
    },
    {
      slug: 'cultural-creative-mall',
      title: '文创商城',
      summary:
        '围绕文化创意商品、系列与设计师组织选购流程，覆盖 SKU、购物车、模拟支付、订单物流、售后评价、会员积分和优惠活动。',
      cardSummary: '文化创意商品商城，串联内容策展、会员与活动。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Element Plus',
        'MyBatis',
        'MySQL',
        'Redis',
      ]),
      features: Object.freeze([
        '文化创意商品',
        '系列与设计师选购',
        '购物车',
        '模拟支付与订单物流',
        '售后评价',
        '会员积分与优惠活动',
      ]),
      businessCategoryIds: Object.freeze(['commerce']),
      businessSubcategoryId: 'cultural-creative',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/cultural-creative-mall.png',
      screenshotAlt: '文创新城真实 C 端首页',
      theme: Object.freeze({ accent: '#FFB5A7', surface: '#FFF8F0', ink: '#5B403F' }),
    },
    {
      slug: 'furniture-home-store',
      title: '栖居家居｜家具商城独立网站',
      summary:
        '单商家自营家具商城，围绕客厅、卧室、餐厅与书房场景组织标准家具选购，覆盖 SKU 与库存、搭配提案、普通配送或送装一体、模拟支付退款、履约验收、评价、退货退款和免费维修，并提供商品、订单、售后、内容与经营数据管理。',
      cardSummary: '场景化家具商城，打通 SKU 选品、送装履约与售后。',
      updatedAt: '2026-12-22',
      frameworks: Object.freeze([
        'Vue 3',
        'Vite',
        'Pinia',
        'Vue Router',
        'Tailwind CSS',
        'Element Plus',
        'ECharts',
        'GSAP',
        'Spring Boot 3',
        'MyBatis',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '空间场景选品',
        '多维筛选与同品类对比',
        'SKU 尺寸与库存',
        '空间搭配提案',
        '普通配送与送装一体',
        '模拟支付、履约验收与售后',
        '商品、库存、订单与内容经营管理',
      ]),
      businessCategoryIds: Object.freeze(['commerce']),
      businessSubcategoryId: 'furniture-retail',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({
        front: Object.freeze({
          available: true,
          entryPath: '/demos/furniture-home-store/front/',
          resetSupported: true,
        }),
        admin: Object.freeze({
          available: true,
          entryPath: '/demos/furniture-home-store/admin/',
          resetSupported: true,
        }),
      }),
      screenshot: '/assets/images/projects/furniture-home-store.png',
      screenshotAlt: '栖居家居真实 C 端首页',
      theme: Object.freeze({ accent: '#7A563D', surface: '#F4F0EC', ink: '#2D2318' }),
    },
    {
      slug: 'home-textile-factory-store',
      title: '栖棉家居｜家纺工厂商城',
      summary:
        '单品牌家纺工厂商城，支持现货、套装与定制商品混合购买，并把库存流水、生产质检、分批发货、售后和商业咨询串成完整履约链路。',
      cardSummary: '家纺工厂直营商城，打通现货、定制与履约。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Tailwind CSS',
        'GSAP',
        'Element Plus',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '现货、套装与定制商品混合购买',
        '库存流水',
        '生产质检',
        '分批发货',
        '售后与商业咨询',
      ]),
      businessCategoryIds: Object.freeze(['commerce', 'brand-factory']),
      businessSubcategoryId: 'home-textile',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/home-textile-factory-store.png',
      screenshotAlt: '栖棉家纺真实 C 端首页',
      theme: Object.freeze({ accent: '#5F7F8D', surface: '#FAF6F0', ink: '#343A40' }),
    },
    {
      slug: 'mens-formalwear-store',
      title: '男士正装独立站',
      summary:
        '单品牌男士正装独立站，围绕职场通勤、正式会议与婚礼宴请，以结构化尺码表、不自动选码的尺码助手、颜色/尺码 SKU 库存和版本化成套搭配组织选购，覆盖购物车、模拟支付、履约物流、售后退换退款、评价与经营管理。',
      cardSummary: '男士正装独立站，以尺码助手与版本化搭配收藏组织选购。',
      updatedAt: '2026-12-22',
      frameworks: Object.freeze([
        'Vue 3',
        'Vite',
        'Pinia',
        'Vue Router',
        'Tailwind CSS',
        'Element Plus',
        'ECharts',
        'GSAP',
        'Spring Boot 3',
        'MyBatis',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '结构化尺码表与尺码助手',
        '主推/备选选码建议',
        '按场景与多维属性筛选',
        '颜色尺码 SKU 库存',
        '版本化成套搭配收藏',
        '购物车、模拟支付与履约物流',
        '退换货售后与穿着评价',
        '商品、订单、售后、优惠券、内容与经营看板',
      ]),
      businessCategoryIds: Object.freeze(['commerce']),
      businessSubcategoryId: 'mens-formalwear',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({
        front: Object.freeze({
          available: true,
          entryPath: '/demos/mens-formalwear-store/front/',
          resetSupported: true,
        }),
        admin: Object.freeze({
          available: true,
          entryPath: '/demos/mens-formalwear-store/admin/',
          resetSupported: true,
        }),
      }),
      screenshot: '/assets/images/projects/mens-formalwear-store.png',
      screenshotAlt: '男士正装独立站真实 C 端首页',
      theme: Object.freeze({ accent: '#F99418', surface: '#F8F6F1', ink: '#02173E' }),
    },
    {
      slug: 'pet-toy-store',
      title: '宠物玩具商城',
      summary:
        '以多宠物档案和适配推荐组织选品，覆盖多规格 SKU、快递与门店自提、积分会员、订单履约、售后评价和经营管理。',
      cardSummary: '宠物用品商城，以多宠物档案组织适配选品。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Pinia',
        'Element Plus',
        'ECharts',
        'MyBatis',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '多宠物档案',
        '适配推荐',
        '多规格 SKU',
        '快递与门店自提',
        '积分会员',
        '订单履约、售后评价与经营管理',
      ]),
      businessCategoryIds: Object.freeze(['commerce']),
      businessSubcategoryId: 'pet-retail',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({
        front: Object.freeze({
          available: true,
          entryPath: '/demos/pet-toy-store/front/',
          resetSupported: true,
        }),
        admin: Object.freeze({
          available: true,
          entryPath: '/demos/pet-toy-store/admin/',
          resetSupported: true,
        }),
      }),
      screenshot: '/assets/images/projects/pet-toy-store.png',
      screenshotAlt: '毛球研究所真实 C 端首页',
      theme: Object.freeze({ accent: '#F57756', surface: '#F4F0E6', ink: '#253645' }),
    },
    {
      slug: 'smart-home-mall',
      title: '智能家居商城',
      summary:
        '围绕智能设备选购、兼容筛选、场景套装和安装预约展开，覆盖支付收货、安装工单、售后评价、内容问答与经营管理。',
      cardSummary: '智能家居商城，围绕场景套装、兼容筛选与安装预约。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Pinia',
        'Element Plus',
        'ECharts',
        'MyBatis',
        'MySQL 8',
      ]),
      features: Object.freeze([
        '智能设备选购',
        '兼容筛选',
        '场景套装',
        '安装预约',
        '支付收货',
        '安装工单、售后评价与内容问答',
        '经营管理',
      ]),
      businessCategoryIds: Object.freeze(['commerce', 'installation']),
      businessSubcategoryId: 'smart-home',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/smart-home-mall.png',
      screenshotAlt: '智能家居商城真实 C 端首页',
      theme: Object.freeze({ accent: '#7C9EB2', surface: '#F7F5F2', ink: '#3E4E5A' }),
    },
    {
      slug: 'sports-marketplace-community',
      title: 'MOTION CLUB 多商家运动商城与社区',
      summary:
        '把多商家运动商品、品牌官方店、跨店结算、售后纠纷与社区互动接入统一账号体系，并覆盖商家工作台和平台治理。',
      cardSummary: '运动装备商城与社区，连接多商家交易和互动。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Pinia',
        'Tailwind CSS',
        'Element Plus',
        'ECharts',
        'MyBatis',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '多商家运动商品',
        '品牌官方店',
        '跨店结算',
        '售后纠纷',
        '社区互动',
        '统一账号',
        '商家工作台与平台治理',
      ]),
      businessCategoryIds: Object.freeze(['marketplace', 'community']),
      businessSubcategoryId: 'sports-retail',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/sports-marketplace-community.png',
      screenshotAlt: 'MOTION CLUB 真实 C 端首页',
      theme: Object.freeze({ accent: '#802C62', surface: '#FCF7FA', ink: '#1A1F2E' }),
    },
    {
      slug: 'travel-gear-store',
      title: '旅游装备商城',
      summary:
        '面向户外旅行场景的自营装备商城，支持按场景、目的地与气候筛选，覆盖 SKU、推荐组合、模拟支付物流、售后、论坛和经营统计。',
      cardSummary: '旅行装备商城，按目的地与场景组织装备选购。',
      updatedAt: '2026-12-13',
      frameworks: Object.freeze([
        'Vue 3',
        'Spring Boot 3',
        'Vite',
        'Pinia',
        'Element Plus',
        'MyBatis',
        'MySQL 8',
        'Redis',
      ]),
      features: Object.freeze([
        '按场景、目的地与气候筛选',
        'SKU',
        '推荐组合',
        '模拟支付物流',
        '售后',
        '论坛',
        '经营统计',
      ]),
      businessCategoryIds: Object.freeze(['commerce', 'outdoor-commerce']),
      businessSubcategoryId: 'travel-gear',
      presence: Object.freeze({ front: true, admin: true, miniProgram: false }),
      previews: Object.freeze({ front: unavailablePreview(), admin: unavailablePreview() }),
      screenshot: '/assets/images/projects/travel-gear-store.png',
      screenshotAlt: 'TRAVEL GEAR 真实 C 端首页',
      theme: Object.freeze({ accent: '#2F6B5E', surface: '#F6F1E7', ink: '#232526' }),
    },
  ]),
})

export const portfolioProjects = PORTFOLIO_CONFIG.projects

export function findProjectBySlug(slug, projects = portfolioProjects) {
  return projects.find((project) => project.slug === slug) ?? null
}

export function getProjectFrameworkSummary(project) {
  return project?.frameworks?.slice(0, 2).join(' / ') ?? ''
}

export function getProjectBusinessLabels(project, config = PORTFOLIO_CONFIG) {
  const categoryLabels = (project?.businessCategoryIds ?? []).map(
    (id) => config.businessCategories.find((category) => category.id === id)?.label ?? id,
  )
  const subcategory = config.businessSubcategories.find(
    (item) => item.id === project?.businessSubcategoryId,
  )
  return subcategory ? [...categoryLabels, subcategory.label] : categoryLabels
}

export function getProjectSupportedSides(project, options = PRESENCE_OPTIONS) {
  return options
    .filter((option) => project?.presence?.[option.id] === true)
    .map((option) => ({ id: option.id, label: option.label }))
}

export function getPreviewPublication(project, side) {
  return project?.previews?.[side] ?? null
}

export function isPreviewPublished(project, side) {
  return getPreviewPublication(project, side)?.available === true
}

export function getPreviewEntry(project, side) {
  const preview = getPreviewPublication(project, side)
  return preview?.available ? preview.entryPath : null
}
