import type { UploadedImageModel } from '@/common/model'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/plugins/vue/i18n'
import ImageCard from '@/views/imgs-management/components/image-card/image-card.vue'

vi.mock('@/services/private-media', () => ({
  loadPrivateMediaUrl: vi.fn(async () => 'blob:fixture-preview'),
  invalidatePrivateMedia: vi.fn(),
  downloadPrivateMedia: vi.fn(async () => true),
}))

function card(type: 'image' | 'video' | 'file' = 'image') {
  const name = type === 'video' ? 'clip.mp4' : type === 'file' ? 'report.pdf' : 'card.png'
  const image: UploadedImageModel = Object.freeze({ type, uuid: 'card', sha: 'sha', dir: '/', path: name, name, size: 0, checked: false, deleting: false })
  return mount(ImageCard, {
    props: { imageObj: image, selected: false },
    global: { plugins: [i18n], directives: { loading: {}, contextmenu: {} }, stubs: { ElDropdown: { template: '<div><slot /><slot name="dropdown" /></div>' }, ElDropdownMenu: true, ElDropdownItem: true, ElImageViewer: true, ElDialog: { template: '<div><slot /></div>' } } },
  })
}

describe('受控媒体卡片（私有鉴权预览）', () => {
  it('选择、下载和加载通过事件上报，预览走 blob 地址，未知体积不伪造', async () => {
    const wrapper = card()
    await flushPromises()
    await wrapper.get('input[type="checkbox"]').setValue(true)
    expect(wrapper.emitted('select')).toEqual([[true]])
    expect(wrapper.props('imageObj').checked).toBe(false)
    await wrapper.get('.download-file').trigger('click')
    expect(wrapper.emitted('action')).toContainEqual(['download'])
    const image = wrapper.get('img')
    expect(image.attributes('src')).toBe('blob:fixture-preview')
    Object.defineProperties(image.element, { naturalWidth: { value: 640 }, naturalHeight: { value: 480 } })
    await image.trigger('load')
    expect(wrapper.emitted('availability')).toEqual([[true]])
    expect(wrapper.text()).toContain('640 × 480')
    expect(wrapper.text()).not.toContain('0 KB')
    await image.trigger('error')
    expect(wrapper.text()).not.toContain('640 × 480')
    await wrapper.setProps({ busy: true })
    expect(wrapper.get('input[type="checkbox"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('视频列表与显式预览均不自动播放，预览使用原生 controls', async () => {
    const wrapper = card('video')
    await flushPromises()
    expect(wrapper.get('video').attributes('autoplay')).toBeUndefined()
    expect(wrapper.get('video').attributes('src')).toBe('blob:fixture-preview')
    await wrapper.get('.image-preview').trigger('click')
    expect(wrapper.get('video.video-preview').attributes('controls')).toBeDefined()
    expect(wrapper.get('video.video-preview').attributes('autoplay')).toBeUndefined()
    wrapper.unmount()
  })

  it('普通文件显示扩展名占位，点击触发下载', async () => {
    const wrapper = card('file')
    await flushPromises()
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('PDF')
    await wrapper.get('.image-preview').trigger('click')
    expect(wrapper.emitted('action')).toContainEqual(['download'])
    wrapper.unmount()
  })
})
