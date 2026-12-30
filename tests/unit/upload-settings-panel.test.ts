import { enableAutoUnmount, mount } from '@vue/test-utils'
import { ElButton } from 'element-plus'
import { afterEach, describe, expect, it } from 'vitest'
import UploadSettingsPanel from '@/views/upload-image/components/upload-settings-panel.vue'
import { createSettingsFixture, fixtureRepository } from '../fixtures/ui-redesign'

enableAutoUnmount(afterEach)

function panel() {
  return mount(UploadSettingsPanel, {
    props: {
      settings: createSettingsFixture(),
      target: fixtureRepository,
      directory: '/',
      displayPath: '/',
      pendingCount: 0,
      pendingBytes: 0,
      uploadedCount: 0,
      hasItems: false,
      busy: false,
      processing: false,
      canUpload: false,
      shortcut: 'Ctrl',
    },
    global: {
      mocks: { $t: (key: string) => key },
      components: { ElButton },
      stubs: { SettingsSyncFeedback: true },
    },
  })
}

describe('上传面板（私有模式，无分享设置）', () => {
  it('不显示链接格式、压缩与水印开关', () => {
    const wrapper = panel()
    expect(wrapper.find('select').exists()).toBe(false)
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(0)
    expect(wrapper.text()).toContain('upload_workspace.private_note')
  })

  it('空队列禁用操作，允许上传时发出事件', async () => {
    const wrapper = panel()
    const upload = wrapper.get('.workspace-actions .el-button--primary')
    const reset = wrapper.get('.workspace-actions .el-button--warning')
    expect(upload.attributes('disabled')).toBeDefined()
    expect(reset.attributes('disabled')).toBeDefined()
    await wrapper.setProps({ hasItems: true, pendingCount: 1, canUpload: true })
    await upload.trigger('click')
    await reset.trigger('click')
    expect(wrapper.emitted('upload')).toEqual([[]])
    expect(wrapper.emitted('reset')).toEqual([[]])
    await wrapper.setProps({ busy: true, canUpload: false })
    expect(upload.attributes('disabled')).toBeDefined()
  })
})
