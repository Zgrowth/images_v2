import { beforeEach, describe, expect, it } from 'vitest'
import { CompressEncoderEnum } from '@/common/model'
import { pinia } from '@/stores'
import { usePicxStore } from '@/stores/picx-store'
import { changeNamingMode, namingMode, validPrefix, validWatermark } from '@/utils/upload-preferences'
import { createLegacySettingsFixture, createSettingsFixture } from '../fixtures/ui-redesign'

const store = usePicxStore(pinia)
beforeEach(() => {
  localStorage.clear()
  store.$reset()
})
describe('上传处理偏好兼容与提交', () => {
  it('默认使用原格式，保存后刷新仍保留该选项', () => {
    expect(store.getUserSettings.compress.encoder).toBe(CompressEncoderEnum.original)
    expect(store.SAVE_UPLOAD_PREFERENCES({ compress: { enable: true, encoder: CompressEncoderEnum.original } })).toBe(true)
    store.$reset()
    expect(store.getUserSettings.compress.encoder).toBe(CompressEncoderEnum.original)
  })
  it('旧原名保持不变，时间戳不删除前缀，切回恢复前缀', () => {
    localStorage.setItem('PICX_IH_SETTINGS', JSON.stringify(createLegacySettingsFixture()))
    store.$reset()
    const original = store.getUserSettings.imageName
    expect(namingMode(original)).toBe('original')
    const saved = { ...original, addPrefix: { enable: true, prefix: 'keep-' } }
    expect(store.SAVE_UPLOAD_PREFERENCES({ imageName: changeNamingMode(saved, 'timestamp') })).toBe(true)
    expect(store.getUserSettings.imageName.addPrefix).toEqual(saved.addPrefix)
    expect(store.SAVE_UPLOAD_PREFERENCES({ imageName: changeNamingMode(store.getUserSettings.imageName, 'hash') })).toBe(true)
    expect(store.getUserSettings.imageName).toEqual({ ...saved, enableHash: true })
  })
  it('非法参数不写本地且不改 Store；编码器与水印位置均保留', () => {
    const snapshot = JSON.stringify(store.getUserSettings)
    expect(store.SAVE_UPLOAD_PREFERENCES({ watermark: { ...store.getUserSettings.watermark, fontSize: NaN } })).toBe(false)
    expect(JSON.stringify(store.getUserSettings)).toBe(snapshot)
    expect(localStorage.getItem('PICX_IH_SETTINGS')).toBeNull()
    expect(validPrefix('../bad')).toBe(false)
    expect(validPrefix('picx-')).toBe(true)
    const watermark = createSettingsFixture().watermark
    expect(validWatermark(watermark)).toBe(true)
    for (const key of ['fontSize', 'opacity', 'rotate', 'gap'] as const)
      expect(validWatermark({ ...watermark, [key]: Infinity })).toBe(false)
    store.uploadTargetBusy = true
    expect(store.SAVE_UPLOAD_PREFERENCES({ compress: { ...store.getUserSettings.compress, enable: false } })).toBe(false)
  })
})
