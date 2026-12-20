export const STATIC_INQUIRY_NOTICE = '当前为静态展示，内容未发送'

export const INQUIRY_LIMITS = Object.freeze({
  title: 80,
  content: 2000,
  extra: 1000,
  question: 2000,
  contactValue: 100,
})

export const CONTACT_METHODS = Object.freeze([
  Object.freeze({ value: 'wechat', label: '微信', inputLabel: '微信号' }),
  Object.freeze({ value: 'qq', label: 'QQ', inputLabel: 'QQ号' }),
])

export const INQUIRY_COPY = Object.freeze({
  demand: Object.freeze({
    eyebrow: '需求咨询',
    title: '说出你的需求',
    description: '说明你想做的项目与关注重点。',
    submitLabel: '提交需求',
  }),
  consultation: Object.freeze({
    eyebrow: '项目咨询',
    title: '联系项目作者',
    description: '写下你对现有项目的问题。',
    submitLabel: '提交问题',
  }),
})

export function getContactMethod(value) {
  return CONTACT_METHODS.find((method) => method.value === value) ?? null
}

export function createInquiryValues(kind) {
  if (kind === 'consultation') {
    return {
      question: '',
      contactMethod: '',
      contactValue: '',
    }
  }
  return {
    title: '',
    content: '',
    extra: '',
    contactMethod: '',
    contactValue: '',
  }
}

function requiredTextError(value, label) {
  return value ? '' : `请填写${label}`
}

function lengthError(value, label, maximum) {
  return value.length > maximum ? `${label}不能超过 ${maximum} 个字符` : ''
}

function validateContact(values) {
  const method = CONTACT_METHODS.some((item) => item.value === values.contactMethod)
    ? values.contactMethod
    : ''
  const contactValue = typeof values.contactValue === 'string' ? values.contactValue.trim() : ''
  return {
    method,
    value: contactValue,
    errors: {
      contactMethod: method ? '' : '请选择微信或 QQ',
      contactValue: contactValue
        ? lengthError(contactValue, '联系方式', INQUIRY_LIMITS.contactValue)
        : '请填写对应的联系方式账号',
    },
  }
}

export function validateInquiryForm(kind, rawValues = {}) {
  const contact = validateContact(rawValues)
  const normalized = {
    ...createInquiryValues(kind),
    contactMethod: contact.method,
    contactValue: contact.value,
  }
  const errors = {
    ...contact.errors,
  }

  if (kind === 'demand') {
    normalized.title = typeof rawValues.title === 'string' ? rawValues.title.trim() : ''
    normalized.content = typeof rawValues.content === 'string' ? rawValues.content.trim() : ''
    normalized.extra = typeof rawValues.extra === 'string' ? rawValues.extra.trim() : ''
    errors.title =
      requiredTextError(normalized.title, '题目名') ||
      lengthError(normalized.title, '题目名', INQUIRY_LIMITS.title)
    errors.content =
      requiredTextError(normalized.content, '需求内容') ||
      lengthError(normalized.content, '需求内容', INQUIRY_LIMITS.content)
    errors.extra = lengthError(normalized.extra, '额外要求', INQUIRY_LIMITS.extra)
  } else if (kind === 'consultation') {
    normalized.question = typeof rawValues.question === 'string' ? rawValues.question.trim() : ''
    errors.question =
      requiredTextError(normalized.question, '问题') ||
      lengthError(normalized.question, '问题', INQUIRY_LIMITS.question)
  } else {
    errors.form = '无法识别表单类型'
  }

  return {
    valid: !Object.values(errors).some(Boolean),
    errors,
    normalized,
  }
}

export function firstInvalidInquiryField(kind, errors) {
  const order =
    kind === 'consultation'
      ? ['question', 'contactMethod', 'contactValue']
      : ['title', 'content', 'extra', 'contactMethod', 'contactValue']
  return order.find((field) => errors?.[field]) ?? ''
}
