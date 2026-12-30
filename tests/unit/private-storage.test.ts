import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createConnectionRepository } from '@/common/api/connection'
import { getRepoPathContentResult } from '@/common/api/dir'
import { invalidatePrivateMedia, loadPrivateMediaUrl, mediaMimeType } from '@/services/private-media'
import { refreshManagementDirectory } from '@/services/repository-content'
import { pinia } from '@/stores'
import { usePicxStore } from '@/stores/picx-store'
import { mediaKind, validateUploadFile } from '@/utils/file-utils'
import { requestResult } from '@/utils/request'

vi.mock('@/utils/request', () => ({ requestResult: vi.fn() }))
vi.mock('@/common/api/dir', () => ({ getRepoPathContentResult: vi.fn() }))

const repo = { owner: 'fixture-owner', repo: 'images-private' }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  usePicxStore(pinia).$reset()
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:fixture'), revokeObjectURL: vi.fn() })
})

describe('私有仓库专用', () => {
  it('自动创建存储仓库时 private 为 true', async () => {
    vi.mocked(requestResult).mockResolvedValue({ ok: true, data: { name: 'images-private', private: true, default_branch: 'master', owner: { login: 'fixture-owner' } } })
    await createConnectionRepository('fixture-token', 'images-private')
    expect(requestResult).toHaveBeenCalledWith(expect.objectContaining({
      url: '/user/repos',
      method: 'POST',
      data: expect.objectContaining({ name: 'images-private', private: true }),
    }), expect.any(Function))
  })

  it('鉴权 blob 预览：按 sha 请求原始字节并缓存，失效后可重试', async () => {
    vi.mocked(requestResult).mockResolvedValue({ ok: true, data: new Blob(['x'], { type: 'application/octet-stream' }) })
    const image = { name: 'a.png', sha: 'abc123' }
    expect(await loadPrivateMediaUrl(repo, image)).toBe('blob:fixture')
    expect(await loadPrivateMediaUrl(repo, image)).toBe('blob:fixture')
    expect(requestResult).toHaveBeenCalledTimes(1)
    expect(requestResult).toHaveBeenCalledWith(expect.objectContaining({
      url: '/repos/fixture-owner/images-private/git/blobs/abc123',
      responseType: 'blob',
      headers: { Accept: 'application/vnd.github.raw+json' },
    }), expect.any(Function))
    invalidatePrivateMedia(repo, 'abc123')
    await loadPrivateMediaUrl(repo, image)
    expect(requestResult).toHaveBeenCalledTimes(2)
  })

  it('blob 加载失败不缓存，下次可重试', async () => {
    vi.mocked(requestResult)
      .mockResolvedValueOnce({ ok: false, error: { kind: 'network', retryable: true } })
      .mockResolvedValueOnce({ ok: true, data: new Blob(['x']) })
    const image = { name: 'b.txt', sha: 'def456' }
    expect(await loadPrivateMediaUrl(repo, image)).toBeNull()
    expect(await loadPrivateMediaUrl(repo, image)).toBe('blob:fixture')
  })

  it('普通文件分类与 MIME', () => {
    expect(mediaKind('a.png')).toBe('image')
    expect(mediaKind('a.mp4')).toBe('video')
    expect(mediaKind('a.pdf')).toBe('file')
    expect(mediaKind('archive.zip')).toBe('file')
    expect(mediaMimeType('a.pdf')).toBe('application/pdf')
    expect(validateUploadFile(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toEqual({ ok: true })
  })

  it('管理目录列出所有文件，不只是图片和视频', async () => {
    vi.mocked(getRepoPathContentResult).mockResolvedValue({
      ok: true,
      data: [
        { type: 'dir', name: 'docs', path: 'docs', sha: 'd1', size: 0 },
        { type: 'file', name: 'photo.png', path: 'photo.png', sha: 's1', size: 10 },
        { type: 'file', name: 'notes.txt', path: 'notes.txt', sha: 's2', size: 20 },
        { type: 'file', name: 'report.pdf', path: 'report.pdf', sha: 's3', size: 30 },
      ],
    })
    const result = await refreshManagementDirectory({ ...repo, branch: 'master' }, '/')
    expect(result.ok).toBe(true)
    const root = usePicxStore(pinia).getDirObject
    expect(root.imageList.map(item => [item.name, item.type])).toEqual([
      ['photo.png', 'image'],
      ['notes.txt', 'file'],
      ['report.pdf', 'file'],
    ])
  })
})
