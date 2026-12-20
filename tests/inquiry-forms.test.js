import { describe, expect, it } from 'vitest'

import {
  INQUIRY_LIMITS,
  STATIC_INQUIRY_NOTICE,
  createInquiryValues,
  firstInvalidInquiryField,
  getContactMethod,
  validateInquiryForm,
} from '../apps/portfolio/src/data/inquiryForms.js'

describe('static inquiry form validation', () => {
  it('uses the exact static result copy and documented contact choices', () => {
    expect(STATIC_INQUIRY_NOTICE).toBe('当前为静态展示，内容未发送')
    expect(getContactMethod('wechat')).toMatchObject({ label: '微信', inputLabel: '微信号' })
    expect(getContactMethod('qq')).toMatchObject({ label: 'QQ', inputLabel: 'QQ号' })
    expect(getContactMethod('unknown')).toBeNull()
  })

  it('rejects every blank or whitespace-only demand field and incomplete contact pair', () => {
    const result = validateInquiryForm('demand', {
      title: '   ',
      content: '\n\t',
      extra: '',
      contactMethod: '',
      contactValue: '',
    })

    expect(result.valid).toBe(false)
    expect(result.errors).toMatchObject({
      title: '请填写题目名',
      content: '请填写需求内容',
      extra: '',
      contactMethod: '请选择微信或 QQ',
      contactValue: '请填写对应的联系方式账号',
    })
    expect(firstInvalidInquiryField('demand', result.errors)).toBe('title')
  })

  it('rejects blank consultation questions and each incomplete contact combination', () => {
    const blank = validateInquiryForm('consultation', {
      question: '   ',
      contactMethod: '',
      contactValue: '',
    })
    expect(blank.errors).toMatchObject({
      question: '请填写问题',
      contactMethod: '请选择微信或 QQ',
      contactValue: '请填写对应的联系方式账号',
    })

    const missingValue = validateInquiryForm('consultation', {
      question: '这个项目用了什么架构？',
      contactMethod: 'wechat',
      contactValue: '   ',
    })
    expect(missingValue.valid).toBe(false)
    expect(missingValue.errors.contactValue).toBe('请填写对应的联系方式账号')

    const missingMethod = validateInquiryForm('consultation', {
      question: '这个项目用了什么架构？',
      contactMethod: '',
      contactValue: 'niuniu',
    })
    expect(missingMethod.valid).toBe(false)
    expect(missingMethod.errors.contactMethod).toBe('请选择微信或 QQ')
    expect(firstInvalidInquiryField('consultation', missingMethod.errors)).toBe('contactMethod')
  })

  it('accepts exact length boundaries and trims valid demand values', () => {
    const result = validateInquiryForm('demand', {
      title: `  ${'题'.repeat(INQUIRY_LIMITS.title)}  `,
      content: ' 需求内容 ',
      extra: ' 额外要求 ',
      contactMethod: 'wechat',
      contactValue: ' niuniubumadaima ',
    })

    expect(result.valid).toBe(true)
    expect(result.normalized).toMatchObject({
      title: '题'.repeat(INQUIRY_LIMITS.title),
      content: '需求内容',
      extra: '额外要求',
      contactMethod: 'wechat',
      contactValue: 'niuniubumadaima',
    })
  })

  it('rejects values one character beyond each documented limit', () => {
    const demand = validateInquiryForm('demand', {
      title: '题'.repeat(INQUIRY_LIMITS.title + 1),
      content: '需'.repeat(INQUIRY_LIMITS.content + 1),
      extra: '额'.repeat(INQUIRY_LIMITS.extra + 1),
      contactMethod: 'qq',
      contactValue: '9'.repeat(INQUIRY_LIMITS.contactValue + 1),
    })
    expect(demand.valid).toBe(false)
    expect(demand.errors.title).toContain(String(INQUIRY_LIMITS.title))
    expect(demand.errors.content).toContain(String(INQUIRY_LIMITS.content))
    expect(demand.errors.extra).toContain(String(INQUIRY_LIMITS.extra))
    expect(demand.errors.contactValue).toContain(String(INQUIRY_LIMITS.contactValue))

    const consultation = validateInquiryForm('consultation', {
      question: '问'.repeat(INQUIRY_LIMITS.question + 1),
      contactMethod: 'qq',
      contactValue: '123456',
    })
    expect(consultation.valid).toBe(false)
    expect(consultation.errors.question).toContain(String(INQUIRY_LIMITS.question))
  })

  it('accepts a complete consultation and rejects unknown form kinds', () => {
    const consultation = validateInquiryForm('consultation', {
      question: ' 这个项目的后台是否真实实现？ ',
      contactMethod: 'qq',
      contactValue: ' 12345678 ',
    })
    expect(consultation.valid).toBe(true)
    expect(consultation.normalized).toEqual({
      question: '这个项目的后台是否真实实现？',
      contactMethod: 'qq',
      contactValue: '12345678',
    })
    expect(createInquiryValues('demand')).toMatchObject({
      title: '',
      content: '',
      extra: '',
      contactMethod: '',
      contactValue: '',
    })

    const unknown = validateInquiryForm('unknown', {})
    expect(unknown.valid).toBe(false)
    expect(unknown.errors.form).toBe('无法识别表单类型')
  })
})
