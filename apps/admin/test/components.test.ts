import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ConflictDialog from '@/components/ConflictDialog.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import StatusTag from '@/components/StatusTag.vue'

const teleportStub = { Teleport: true }

describe('StatusTag', () => {
  const cases: Array<[string, string, string]> = [
    ['draft', '草稿', 'tag-neutral'],
    ['pending_review', '待审核', 'tag-warn'],
    ['approved', '已通过', 'tag-info'],
    ['published', '已发布', 'tag-ok'],
  ]

  for (const [status, label, tone] of cases) {
    it(`renders ${status} with text and tone`, () => {
      const wrapper = mount(StatusTag, { props: { status } })
      expect(wrapper.text()).toBe(label)
      expect(wrapper.classes()).toContain(tone)
    })
  }

  it('falls back to the raw status for unknown values', () => {
    const wrapper = mount(StatusTag, { props: { status: 'archived' } })
    expect(wrapper.text()).toBe('archived')
    expect(wrapper.classes()).toContain('tag-neutral')
  })
})

describe('ConflictDialog', () => {
  it('shows both versions and emits each of the three choices', async () => {
    const wrapper = mount(ConflictDialog, {
      props: { open: true, localVersion: 3, serverVersion: 5 },
      global: { stubs: teleportStub },
    })

    expect(wrapper.text()).toContain('v3')
    expect(wrapper.text()).toContain('v5')

    const buttons = wrapper.findAll('button')
    const byText = (text: string) => buttons.find((button) => button.text() === text)

    await byText('复制我的修改')?.trigger('click')
    await byText('加载最新版本')?.trigger('click')
    await byText('稍后处理')?.trigger('click')

    expect(wrapper.emitted('copy')).toHaveLength(1)
    expect(wrapper.emitted('load')).toHaveLength(1)
    expect(wrapper.emitted('later')).toHaveLength(1)
  })

  it('disables copying when there is no local draft to copy', () => {
    const wrapper = mount(ConflictDialog, {
      props: { open: true, localVersion: 3, serverVersion: 5, canCopy: false },
      global: { stubs: teleportStub },
    })
    const copyButton = wrapper.findAll('button').find((button) => button.text() === '复制我的修改')
    expect(copyButton?.attributes('disabled')).toBeDefined()
  })

  it('treats Esc as "later"', async () => {
    const wrapper = mount(ConflictDialog, {
      props: { open: true, localVersion: 1, serverVersion: 2 },
      global: { stubs: teleportStub },
      attachTo: document.body,
    })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('later')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('RejectDialog', () => {
  it('keeps submit disabled until a reason is typed, then emits the trimmed reason', async () => {
    const wrapper = mount(RejectDialog, {
      props: { open: true, title: '合成新闻' },
      global: { stubs: teleportStub },
    })

    const submit = () => wrapper.findAll('button').find((button) => button.text().includes('确认驳回'))
    expect(submit()?.attributes('disabled')).toBeDefined()

    await wrapper.find('textarea').setValue('   缺少学校确认的数据   ')
    expect(submit()?.attributes('disabled')).toBeUndefined()

    await submit()?.trigger('click')
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['缺少学校确认的数据'])
  })

  it('blocks reasons longer than 500 characters', async () => {
    const wrapper = mount(RejectDialog, {
      props: { open: true, title: '合成新闻' },
      global: { stubs: teleportStub },
    })

    await wrapper.find('textarea').setValue('字'.repeat(501))
    const submit = wrapper.findAll('button').find((button) => button.text().includes('确认驳回'))
    expect(submit?.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('501 / 500')
  })
})
