import bedroomImage from '../assets/images/home/processed/scene-bedroom-1600.webp'
import diningImage from '../assets/images/home/processed/scene-dining-1600.webp'
import livingImage from '../assets/images/home/processed/hero-living-room-1600.webp'
import materialImage from '../assets/images/home/processed/craft-material-1600.webp'
import studyImage from '../assets/images/home/processed/scene-study-1600.webp'

export const FRONT_STATE_STORAGE_KEY =
  'vibe-coding-wiki:furniture-home-store:front:state:v1'

export const FRONT_DEMO_ACCOUNT = Object.freeze({
  username: 'linzhixia',
  password: 'Test123456',
})

const SCENE_IMAGES = {
  客厅: livingImage,
  卧室: bedroomImage,
  餐厅: diningImage,
  书房: studyImage,
}

function createSku(
  skuId,
  skuCode,
  price,
  stock,
  width,
  length,
  height,
  valueId,
  valueName,
  imageUrl,
) {
  return {
    skuId,
    skuCode,
    salePrice: price,
    imageUrl,
    lengthCm: length,
    widthCm: width,
    heightCm: height,
    status: 1,
    onHandQuantity: stock,
    lockedQuantity: 0,
    availableStock: stock,
    warningThreshold: 2,
    specValues: [
      {
        skuId,
        specId: 1,
        specName: '配置',
        specValueId: valueId,
        specValue: valueName,
      },
    ],
  }
}

function createProduct({
  productId,
  productName,
  subtitle,
  descriptionText,
  categoryId,
  categoryName,
  styleId,
  styleName,
  sceneIds,
  sceneNames,
  materialIds,
  materialNames,
  mainImageUrl,
  skus,
  salesCount,
  images = [],
  relatedCareArticles = [],
  status = 1,
}) {
  const prices = skus.map((sku) => Number(sku.salePrice))
  return {
    productId,
    productName,
    subtitle,
    descriptionText,
    categoryId,
    categoryName,
    styleId,
    styleName,
    mainImageUrl,
    salesCount,
    status,
    visible: status === 1,
    publishedAt: '2026-12-10 10:00:00',
    createdAt: '2026-12-01 10:00:00',
    updatedAt: '2026-12-20 09:00:00',
    scenes: sceneIds.map((sceneId, index) => ({
      sceneId,
      sceneName: sceneNames[index],
    })),
    materials: materialIds.map((itemId, index) => ({
      itemId,
      name: materialNames[index],
    })),
    images,
    specs: [
      {
        specId: 1,
        specName: '配置',
        values: skus.map((sku) => ({
          specValueId: sku.specValues[0].specValueId,
          specValue: sku.specValues[0].specValue,
        })),
      },
    ],
    skus,
    relatedCareArticles,
    minPrice: Math.min(...prices).toFixed(2),
    maxPrice: Math.max(...prices).toFixed(2),
    availableStock: skus.reduce((sum, sku) => sum + sku.availableStock, 0),
    skuCount: skus.length,
    minLengthCm: Math.min(...skus.map((sku) => sku.lengthCm)),
    minWidthCm: Math.min(...skus.map((sku) => sku.widthCm)),
    minHeightCm: Math.min(...skus.map((sku) => sku.heightCm)),
  }
}

function createAddress() {
  return {
    addressId: 4001,
    receiverName: '林知夏',
    receiverMobile: '13918130823',
    province: '上海市',
    city: '上海市',
    district: '徐汇区',
    detailAddress: '衡山路 88 号 3 单元 502',
    addressTag: '家',
    defaultAddress: true,
  }
}

function createOrderItem(orderItemId, product, sku, quantity, status = 1) {
  const specText = sku.specValues.map((item) => item.specValue).join(' / ')
  return {
    orderItemId,
    productId: product.productId,
    skuId: sku.skuId,
    productName: product.productName,
    skuCode: sku.skuCode,
    specText,
    imageUrl: sku.imageUrl || product.mainImageUrl,
    unitPrice: sku.salePrice,
    quantity,
    itemAmount: Number(sku.salePrice) * quantity,
    status,
  }
}

function createTimeline(status, createdAt, paidAt = null, completedAt = null) {
  const logs = [
    {
      logId: 1,
      fromStatus: null,
      toStatus: 1,
      changeReason: '订单已提交',
      createdAt,
    },
  ]
  if (paidAt) {
    logs.push({
      logId: logs.length + 1,
      fromStatus: 1,
      toStatus: 2,
      changeReason: '支付成功',
      createdAt: paidAt,
    })
  }
  if ([5, 6, 7, 8].includes(status)) {
    logs.push({
      logId: logs.length + 1,
      fromStatus: 2,
      toStatus: status,
      changeReason: status === 8 ? '订单已完成' : '商家开始安排配送与安装',
      createdAt: completedAt || paidAt,
    })
  }
  return logs
}

function createFulfillment(orderId, deliveryMode, status) {
  const scheduled = status >= 2
  return {
    fulfillmentId: orderId + 1000,
    orderId,
    deliveryMode,
    status,
    currentAppointmentId: scheduled ? orderId + 2000 : null,
    deliveryName: scheduled ? '验证配送员' : null,
    deliveryMobile: scheduled ? '13600001234' : null,
    installName: deliveryMode === 2 && scheduled ? '验证安装师' : null,
    installMobile: deliveryMode === 2 && scheduled ? '13700005678' : null,
    adminRemark: scheduled ? '送装服务已完成并现场交接' : null,
    completedAt: status >= 5 ? '2026-12-18 16:00:00' : null,
    confirmDeadline: status >= 5 ? '2026-12-25 16:00:00' : null,
    completedResult: status >= 5 ? '普通配送已送达，现场交接完成' : null,
    appointments: scheduled
      ? [
          {
            appointmentId: orderId + 2000,
            appointmentStart: '2026-12-18 09:00:00',
            appointmentEnd: '2026-12-18 11:00:00',
            status: 1,
            changeReason: '首次预约',
            operatorAdminId: 9001,
            createdAt: '2026-12-17 10:00:00',
          },
        ]
      : [],
    exceptions: [],
    acceptance: null,
  }
}

function createOrder({
  orderId,
  orderNo,
  status,
  deliveryMode,
  item,
  createdAt,
  paidAt = null,
  completedAt = null,
  fulfillmentStatus = 1,
  cancelRequest = null,
  refunds = [],
}) {
  const productAmount = Number(item.itemAmount)
  const serviceFee = deliveryMode === 2 ? 399 : 0
  const payableAmount = productAmount + serviceFee
  const paid = Boolean(paidAt)
  return {
    orderId,
    orderNo,
    userId: 1001,
    username: 'linzhixia',
    nickname: '林知夏',
    consumerMobile: '13918130823',
    deliveryMode,
    receiverName: '林知夏',
    receiverMobile: '13918130823',
    province: '上海市',
    city: '上海市',
    district: '徐汇区',
    detailAddress: '衡山路 88 号 3 单元 502',
    addressTag: '家',
    productAmount,
    serviceFee,
    payableAmount,
    paidAmount: paid ? payableAmount : 0,
    status,
    paidAt,
    startedAt: paidAt,
    confirmedAt: status === 8 ? completedAt : null,
    confirmType: status === 8 ? 1 : null,
    completedAt: status === 8 ? completedAt : null,
    createdAt,
    updatedAt: completedAt || paidAt || createdAt,
    cancelledAt: status === 4 ? completedAt : null,
    cancelReason: status === 4 ? '下单后计划调整' : null,
    items: [item],
    timeline: createTimeline(status, createdAt, paidAt, completedAt),
    payment: paid
      ? {
          paymentId: orderId + 3000,
          payAmount: payableAmount,
          payType: 1,
          status: 2,
          paidAt,
        }
      : status === 1
        ? {
            paymentId: orderId + 3000,
            payAmount: payableAmount,
            payType: 1,
            status: 1,
            paidAt: null,
          }
        : null,
    cancelRequest,
    refunds,
    fulfillment: paid && status !== 4 ? createFulfillment(orderId, deliveryMode, fulfillmentStatus) : null,
  }
}

function createCareArticle() {
  return {
    articleId: 3001,
    title: '胡桃木家具的日常养护',
    coverUrl: materialImage,
    summaryText: '从清洁、湿度与木蜡油护理三个动作，理解胡桃木家具随时间变化的纹理。',
    contentText:
      '日常清洁优先使用拧干的软布，沿着木纹方向擦去浮尘。\n\n室内相对湿度宜保持稳定，避免暖气或空调直吹家具表面。\n\n每三至六个月可使用不含研磨颗粒的木蜡油薄薄养护一次，并在通风处静置。',
    sortNo: 1,
    status: 1,
    publishAt: '2026-12-12 09:00:00',
    createdAt: '2026-12-10 09:00:00',
    updatedAt: '2026-12-20 09:00:00',
    images: [
      {
        imageId: 3101,
        imageUrl: materialImage,
        sortNo: 1,
      },
    ],
    materialIds: [1, 2],
    materialNames: ['胡桃木', '实木'],
    categoryIds: [301, 302],
    categoryNames: ['休闲椅', '餐边柜'],
  }
}

function createDiagnosisIssue() {
  return {
    issueId: 6001,
    issueName: '椅架使用中有轻微异响',
    descriptionText: '先检查摆放地面和连接件，再判断是否需要申请免费维修。',
    sortNo: 1,
    status: 1,
    stepCount: 2,
    createdAt: '2026-12-10 09:00:00',
    updatedAt: '2026-12-20 09:00:00',
    categoryIds: [301, 302],
    categoryNames: ['休闲椅', '餐边柜'],
    steps: [
      {
        stepId: 6101,
        stepTitle: '确认地面与脚垫',
        stepDescription: '检查地面是否平整，脚垫是否完整着地。',
        imageUrl: '',
        sortNo: 1,
        status: 1,
      },
      {
        stepId: 6102,
        stepTitle: '检查连接件',
        stepDescription: '确认连接件无明显松动；如仍有异响，可继续转维修申请。',
        imageUrl: '',
        sortNo: 2,
        status: 1,
      },
    ],
  }
}

export function createDemoSeed() {
  const livingChairImage = studyImage
  const loungeChairImage = livingImage
  const cabinetImage = diningImage
  const careArticle = createCareArticle()

  const spruceChair = createProduct({
    productId: 1002,
    productName: '云杉会客椅',
    subtitle: '柔和靠背与细腿比例，让会客区保持轻盈',
    descriptionText: '以云杉木的清晰纹理和柔软坐面，回应日常交谈与短暂停留。',
    categoryId: 301,
    categoryName: '休闲椅',
    styleId: 1,
    styleName: '原木',
    sceneIds: [1],
    sceneNames: ['客厅'],
    materialIds: [1],
    materialNames: ['实木'],
    mainImageUrl: livingChairImage,
    salesCount: 7,
    relatedCareArticles: [
      {
        articleId: careArticle.articleId,
        title: careArticle.title,
        summaryText: careArticle.summaryText,
        coverUrl: careArticle.coverUrl,
        publishAt: careArticle.publishAt,
      },
    ],
    skus: [
      createSku(20011, 'YS-CHAIR-LITE-01', '1099.00', 12, 56, 58, 78, 1, '轻享版', livingChairImage),
      createSku(20012, 'YS-CHAIR-COMFORT-01', '1399.00', 10, 58, 60, 80, 2, '舒适版', livingChairImage),
      createSku(20013, 'YS-CHAIR-CLASSIC-01', '1799.00', 4, 60, 62, 82, 3, '经典版', livingChairImage),
      createSku(20014, 'YS-CHAIR-PREMIUM-01', '2199.00', 6, 62, 64, 84, 4, '尊享版', livingChairImage),
    ],
  })

  const leisureChair = createProduct({
    productId: 1001,
    productName: '原木休闲椅',
    subtitle: '轻巧线条与自然木色，适合阅读与休憩',
    descriptionText: '胡桃木框架搭配亚麻软包，以克制比例容纳长时间阅读与放松。',
    categoryId: 301,
    categoryName: '休闲椅',
    styleId: 1,
    styleName: '原木',
    sceneIds: [1, 4],
    sceneNames: ['客厅', '书房'],
    materialIds: [1, 2],
    materialNames: ['胡桃木', '亚麻'],
    mainImageUrl: loungeChairImage,
    salesCount: 5,
    relatedCareArticles: [
      {
        articleId: careArticle.articleId,
        title: careArticle.title,
        summaryText: careArticle.summaryText,
        coverUrl: careArticle.coverUrl,
        publishAt: careArticle.publishAt,
      },
    ],
    skus: [
      createSku(10011, 'YM-CHAIR-LITE-01', '1299.00', 10, 56, 58, 78, 1, '轻享版', loungeChairImage),
      createSku(10012, 'YM-CHAIR-COMFORT-01', '1599.00', 8, 58, 60, 80, 2, '舒适版', loungeChairImage),
      createSku(10013, 'YM-CHAIR-CLASSIC-01', '2199.00', 6, 60, 62, 82, 3, '经典版', loungeChairImage),
      createSku(10014, 'YM-CHAIR-PREMIUM-01', '2599.00', 6, 62, 64, 84, 4, '尊享版', loungeChairImage),
    ],
  })

  const sideboard = createProduct({
    productId: 1003,
    productName: '胡桃木餐边柜',
    subtitle: '温润木色与从容收纳，适合餐厅边墙',
    descriptionText: '以餐厅边墙的尺度组织封闭收纳与展示台面，保留日常器物的呼吸感。',
    categoryId: 302,
    categoryName: '餐边柜',
    styleId: 2,
    styleName: '现代简约',
    sceneIds: [3],
    sceneNames: ['餐厅'],
    materialIds: [1],
    materialNames: ['胡桃木'],
    mainImageUrl: cabinetImage,
    salesCount: 4,
    relatedCareArticles: [
      {
        articleId: careArticle.articleId,
        title: careArticle.title,
        summaryText: careArticle.summaryText,
        coverUrl: careArticle.coverUrl,
        publishAt: careArticle.publishAt,
      },
    ],
    skus: [
      createSku(10031, 'HT-CABINET-01', '1999.00', 12, 150, 40, 82, 1, '标准版', cabinetImage),
      createSku(10032, 'HT-CABINET-02', '2399.00', 6, 170, 42, 84, 2, '加长版', cabinetImage),
    ],
  })

  const address = createAddress()
  const completedItem = createOrderItem(70041, leisureChair, leisureChair.skus[0], 1, 1)
  const pendingAcceptItem = createOrderItem(70051, sideboard, sideboard.skus[0], 1, 1)
  const pendingPayItem = createOrderItem(70011, spruceChair, spruceChair.skus[1], 1, 1)
  const paidItem = createOrderItem(70021, leisureChair, leisureChair.skus[1], 1, 1)
  const cancelledItem = createOrderItem(70031, sideboard, sideboard.skus[0], 1, 1)

  const completedOrder = createOrder({
    orderId: 5004,
    orderNo: 'FUR202612180004',
    status: 8,
    deliveryMode: 1,
    item: completedItem,
    createdAt: '2026-12-14 13:36:58',
    paidAt: '2026-12-14 13:38:00',
    completedAt: '2026-12-18 16:00:00',
    fulfillmentStatus: 7,
  })
  completedOrder.refunds.push({
    refundId: 8001,
    sourceType: 2,
    sourceBusinessNo: 'AS-FUR-0001',
    productRefundAmount: '0.00',
    serviceFeeRefundAmount: '0.00',
    refundAmount: '0.00',
    status: 2,
    completedAt: '2026-12-19 10:00:00',
  })

  return {
    captcha: { captchaId: 'demo-captcha', code: 'DEMO' },
    users: [
      {
        userId: 1001,
        username: 'linzhixia',
        password: 'Test123456',
        nickname: '林知夏',
        mobile: '13918130823',
        avatarUrl: '',
        bio: '喜欢木色、自然光与刚好合适的尺度。',
        status: 1,
      },
    ],
    profile: {
      userId: 1001,
      username: 'linzhixia',
      nickname: '林知夏',
      mobile: '13918130823',
      avatarUrl: '',
      bio: '喜欢木色、自然光与刚好合适的尺度。',
      status: 1,
    },
    addresses: [address],
    favorites: [{ productId: 1001 }, { productId: 1003 }],
    browseHistory: [],
    notifications: [
      {
        notificationId: 8101,
        category: 'ORDER',
        title: '订单已完成',
        content: '原木休闲椅已完成确认收货，期待你的使用反馈。',
        businessId: 5004,
        businessType: 'ORDER',
        read: false,
        readAt: null,
        createdAt: '2026-12-18 16:00:00',
      },
      {
        notificationId: 8102,
        category: 'AFTER_SALE',
        title: '售后申请已受理',
        content: '退货退款申请已进入审核。',
        businessId: 6001,
        businessType: 'AFTER_SALE',
        read: true,
        readAt: '2026-12-19 11:00:00',
        createdAt: '2026-12-19 10:30:00',
      },
    ],
    scenes: [
      {
        sceneId: 1,
        sceneName: '客厅',
        coverUrl: livingImage,
        descriptionText: '让客厅同时容纳独处、会客与缓慢展开的日常。',
        sortNo: 1,
        status: 1,
      },
      {
        sceneId: 2,
        sceneName: '卧室',
        coverUrl: bedroomImage,
        descriptionText: '用柔和触感与安静木色收束一天的节奏。',
        sortNo: 2,
        status: 1,
      },
      {
        sceneId: 3,
        sceneName: '餐厅',
        coverUrl: diningImage,
        descriptionText: '从围坐与取放动作出发，组织餐桌与边柜。',
        sortNo: 3,
        status: 1,
      },
      {
        sceneId: 4,
        sceneName: '书房',
        coverUrl: studyImage,
        descriptionText: '一桌一椅一束光，为专注留下清楚边界。',
        sortNo: 4,
        status: 1,
      },
    ],
    categories: [
      {
        categoryId: 300,
        categoryName: '家具',
        parentId: null,
        status: 1,
        sortNo: 1,
        productCount: 3,
        children: [
          {
            categoryId: 301,
            categoryName: '休闲椅',
            parentId: 300,
            status: 1,
            sortNo: 1,
            productCount: 2,
            children: [],
          },
          {
            categoryId: 302,
            categoryName: '餐边柜',
            parentId: 300,
            status: 1,
            sortNo: 2,
            productCount: 1,
            children: [],
          },
        ],
      },
    ],
    styles: [
      { itemId: 1, name: '原木', sortNo: 1, status: 1, productCount: 2 },
      { itemId: 2, name: '现代简约', sortNo: 2, status: 1, productCount: 1 },
    ],
    materials: [
      { itemId: 1, name: '胡桃木', sortNo: 1, status: 1, productCount: 3 },
      { itemId: 2, name: '亚麻', sortNo: 2, status: 1, productCount: 1 },
      { itemId: 3, name: '实木', sortNo: 3, status: 1, productCount: 2 },
    ],
    products: [leisureChair, spruceChair, sideboard],
    spaceCollections: [
      {
        collectionId: 2001,
        sceneId: 3,
        sceneName: '餐厅',
        collectionName: '餐厅边柜搭配提案',
        coverUrl: cabinetImage,
        descriptionText: '以胡桃木餐边柜为核心，搭配自然木色与温暖餐具，营造整洁有序的餐厅角落。',
        sortNo: 1,
        status: 1,
        productCount: 1,
        minPrice: '1999.00',
        maxPrice: '2399.00',
        createdAt: '2026-12-10 09:00:00',
        updatedAt: '2026-12-20 09:00:00',
        items: [
          {
            itemId: 2101,
            productId: 1003,
            productName: sideboard.productName,
            productImageUrl: cabinetImage,
            recommendQuantity: 1,
            sortNo: 1,
            minPrice: '1999.00',
            maxPrice: '2399.00',
            product: sideboard,
          },
        ],
      },
      {
        collectionId: 2002,
        sceneId: 1,
        sceneName: '客厅',
        collectionName: '客厅松弛阅读角',
        coverUrl: livingImage,
        descriptionText: '以两把尺度不同的休闲椅围合窗边，让阅读与交谈都有从容位置。',
        sortNo: 2,
        status: 1,
        productCount: 2,
        minPrice: '1099.00',
        maxPrice: '2599.00',
        createdAt: '2026-12-10 09:00:00',
        updatedAt: '2026-12-20 09:00:00',
        items: [
          {
            itemId: 2102,
            productId: 1001,
            productName: leisureChair.productName,
            productImageUrl: leisureChair.mainImageUrl,
            recommendQuantity: 1,
            sortNo: 1,
            minPrice: '1299.00',
            maxPrice: '2599.00',
            product: leisureChair,
          },
          {
            itemId: 2103,
            productId: 1002,
            productName: spruceChair.productName,
            productImageUrl: spruceChair.mainImageUrl,
            recommendQuantity: 1,
            sortNo: 2,
            minPrice: '1099.00',
            maxPrice: '2199.00',
            product: spruceChair,
          },
        ],
      },
    ],
    careArticles: [careArticle],
    diagnosisIssues: [createDiagnosisIssue()],
    cart: [],
    orders: [
      createOrder({
        orderId: 5001,
        orderNo: 'FUR202612200001',
        status: 1,
        deliveryMode: 2,
        item: pendingPayItem,
        createdAt: '2026-12-20 09:30:00',
      }),
      createOrder({
        orderId: 5002,
        orderNo: 'FUR202612190002',
        status: 2,
        deliveryMode: 2,
        item: paidItem,
        createdAt: '2026-12-19 11:30:00',
        paidAt: '2026-12-19 11:32:00',
        fulfillmentStatus: 1,
      }),
      createOrder({
        orderId: 5003,
        orderNo: 'FUR202612180003',
        status: 4,
        deliveryMode: 1,
        item: cancelledItem,
        createdAt: '2026-12-18 09:00:00',
        paidAt: '2026-12-18 09:05:00',
        completedAt: '2026-12-18 10:00:00',
        fulfillmentStatus: 1,
      }),
      completedOrder,
      createOrder({
        orderId: 5005,
        orderNo: 'FUR202612150005',
        status: 7,
        deliveryMode: 2,
        item: pendingAcceptItem,
        createdAt: '2026-12-15 09:00:00',
        paidAt: '2026-12-15 09:05:00',
        completedAt: '2026-12-18 16:00:00',
        fulfillmentStatus: 5,
      }),
    ],
    afterSales: [
      {
        afterSaleId: 6001,
        businessNo: 'AS-FUR-0001',
        userId: 1001,
        username: 'linzhixia',
        nickname: '林知夏',
        orderId: 5004,
        orderNo: 'FUR202612180004',
        orderItemId: 70041,
        productId: 1001,
        productName: '原木休闲椅',
        productImageUrl: loungeChairImage,
        skuId: 10013,
        skuCode: 'YM-CHAIR-CLASSIC-01',
        afterSaleType: 2,
        quantity: 1,
        reasonCode: 'FUNCTION',
        issueDesc: '使用后出现轻微异响，已按自助诊断检查连接件。',
        refundAmount: '0.00',
        imageCount: 0,
        returnNote: null,
        trackingNo: null,
        returnedAt: null,
        receivedAt: null,
        resellable: null,
        repairStartedAt: null,
        repairFinishedAt: null,
        repairResult: null,
        reviewReason: null,
        reviewedBy: null,
        reviewedAt: null,
        completedAt: '2026-12-19 15:00:00',
        status: 5,
        imageUrls: [],
        timeline: [
          {
            logId: 1,
            fromStatus: null,
            toStatus: 1,
            operatorType: 1,
            operatorId: 1001,
            changeReason: '提交售后申请',
            createdAt: '2026-12-19 09:30:00',
          },
          {
            logId: 2,
            fromStatus: 1,
            toStatus: 5,
            operatorType: 2,
            operatorId: 9001,
            changeReason: '免费维修完成',
            createdAt: '2026-12-19 15:00:00',
          },
        ],
        createdAt: '2026-12-19 09:30:00',
        updatedAt: '2026-12-19 15:00:00',
      },
    ],
    reviews: [
      {
        reviewId: 7001,
        orderId: 5003,
        orderItemId: 70031,
        productId: 1003,
        productName: '胡桃木餐边柜',
        productImageUrl: cabinetImage,
        skuId: 10031,
        skuCode: 'HT-CABINET-01',
        nickname: '陈予安',
        rating: 5,
        content: '木色和餐边墙很协调，收纳也足够日常使用。',
        imageUrls: [],
        images: [],
        status: 1,
        visible: true,
        createdAt: '2026-12-16 13:00:00',
      },
    ],
    idempotency: {},
    sequence: 10000,
  }
}
