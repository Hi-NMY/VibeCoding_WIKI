export const PORTFOLIO_MOCK_NOTICE =
  '线上演示仅使用前端 mock 数据，不代表原项目已接入真实后端、数据库、支付、物流或存储服务。'

const unavailableSide = () => ({
  available: false,
  entryPath: null,
  resetSupported: false,
})

export const portfolioProjects = Object.freeze([
  {
    slug: 'camping-gear-marketplace',
    title: '露营装备商城系统',
    summary:
      '连接用户选购、商家履约与平台治理，覆盖多 SKU 商品、跨店结算、按商家拆单、模拟支付物流、售后仲裁和露营社区。',
    cardSummary: '户外露营装备商城，覆盖多商家交易、履约与社区。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: '山野装备库真实 C 端首页',
    businessTypes: ['户外露营', '多商家电商', '社区'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Pinia',
      'Element Plus',
      'Spring Boot 3',
      'MyBatis',
      'MySQL 8',
    ],
    updatedAt: '2026-12-12',
    theme: {
      accent: '#D4A72C',
      surface: '#F3F2EE',
      ink: '#24281F',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'cultural-creative-mall',
    title: '文创商城',
    summary:
      '围绕文化创意商品、系列与设计师组织选购流程，覆盖 SKU、购物车、模拟支付、订单物流、售后评价、会员积分和优惠活动。',
    cardSummary: '文化创意商品商城，串联内容策展、会员与活动。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: '文创新城真实 C 端首页',
    businessTypes: ['文化创意', '电商商城'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Element Plus',
      'Spring Boot 3',
      'MyBatis',
      'MySQL',
      'Redis',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#FFB5A7',
      surface: '#FFF8F0',
      ink: '#5B403F',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'home-textile-factory-store',
    title: '栖棉家居｜家纺工厂商城',
    summary:
      '单品牌家纺工厂商城，支持现货、套装与定制商品混合购买，并把库存流水、生产质检、分批发货、售后和商业咨询串成完整履约链路。',
    cardSummary: '家纺工厂直营商城，打通现货、定制与履约。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: '栖棉家纺真实 C 端首页',
    businessTypes: ['家纺零售', '品牌工厂'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Tailwind CSS',
      'GSAP',
      'Element Plus',
      'Spring Boot 3',
      'MySQL 8',
      'Redis',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#5F7F8D',
      surface: '#FAF6F0',
      ink: '#343A40',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'pet-toy-store',
    title: '宠物玩具商城',
    summary:
      '以多宠物档案和适配推荐组织选品，覆盖多规格 SKU、快递与门店自提、积分会员、订单履约、售后评价和经营管理。',
    cardSummary: '宠物用品商城，以多宠物档案组织适配选品。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: '毛球研究所真实 C 端首页',
    businessTypes: ['宠物零售', '电商商城'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Pinia',
      'Element Plus',
      'ECharts',
      'Spring Boot 3',
      'MyBatis',
      'MySQL 8',
      'Redis',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#F57756',
      surface: '#F4F0E6',
      ink: '#253645',
    },
    front: {
      available: true,
      entryPath: '/demos/pet-toy-store/front/',
      resetSupported: true,
    },
    admin: {
      available: true,
      entryPath: '/demos/pet-toy-store/admin/',
      resetSupported: true,
    },
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'smart-home-mall',
    title: '智能家居商城',
    summary:
      '围绕智能设备选购、兼容筛选、场景套装和安装预约展开，覆盖支付收货、安装工单、售后评价、内容问答与经营管理。',
    cardSummary: '智能家居商城，围绕场景套装、兼容筛选与安装预约。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: '智能家居商城真实 C 端首页',
    businessTypes: ['智能家居', '电商商城', '安装服务'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Pinia',
      'Element Plus',
      'ECharts',
      'Spring Boot 3',
      'MyBatis',
      'MySQL 8',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#7C9EB2',
      surface: '#F7F5F2',
      ink: '#3E4E5A',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'sports-marketplace-community',
    title: 'MOTION CLUB 多商家运动商城与社区',
    summary:
      '把多商家运动商品、品牌官方店、跨店结算、售后纠纷与社区互动接入统一账号体系，并覆盖商家工作台和平台治理。',
    cardSummary: '运动装备商城与社区，连接多商家交易和互动。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: 'MOTION CLUB 真实 C 端首页',
    businessTypes: ['运动零售', '多商家电商', '社区'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Pinia',
      'Tailwind CSS',
      'Element Plus',
      'ECharts',
      'Spring Boot 3',
      'MyBatis',
      'MySQL 8',
      'Redis',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#802C62',
      surface: '#FCF7FA',
      ink: '#1A1F2E',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
  {
    slug: 'travel-gear-store',
    title: '旅游装备商城',
    summary:
      '面向户外旅行场景的自营装备商城，支持按场景、目的地与气候筛选，覆盖 SKU、推荐组合、模拟支付物流、售后、论坛和经营统计。',
    cardSummary: '旅行装备商城，按目的地与场景组织装备选购。',
    frameworkSummary: 'Vue 3 / Spring Boot 3',
    screenshotAlt: 'TRAVEL GEAR 真实 C 端首页',
    businessTypes: ['旅游装备', '户外电商'],
    frameworks: [
      'Vue 3',
      'Vite',
      'Pinia',
      'Element Plus',
      'Spring Boot 3',
      'MyBatis',
      'MySQL 8',
      'Redis',
    ],
    updatedAt: '2026-12-13',
    theme: {
      accent: '#2F6B5E',
      surface: '#F6F1E7',
      ink: '#232526',
    },
    front: unavailableSide(),
    admin: unavailableSide(),
    mockNotice: PORTFOLIO_MOCK_NOTICE,
  },
])

export function findProjectBySlug(slug, projects = portfolioProjects) {
  return projects.find((project) => project.slug === slug) ?? null
}

export function getPreviewEntry(project, side) {
  return project?.[side]?.available ? project[side].entryPath : null
}
