import type { UploadedImageModel } from '@/common/model'
import type { RepositoryIdentity } from '@/common/model/github-connection'
import { requestResult } from '@/utils/request'

/**
 * 私有仓库媒体加载：<img> 无法携带 Authorization 头，
 * 因此先用带鉴权的 Git Blob API 拉原始字节，再转成 blob: 地址预览/下载。
 * 按 owner/repo/sha 缓存（sha 不可变），并发上限 4，失败清缓存以便重试。
 */
const MAX_CONCURRENT = 4
const cache = new Map<string, Promise<string | null>>()
let active = 0
const waiters: Array<() => void> = []

const MIME_BY_SUFFIX: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  bmp: 'image/bmp',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  json: 'application/json',
}

export function mediaMimeType(name: string, fallback = ''): string {
  const suffix = name.split('.').pop()?.toLowerCase() ?? ''
  return MIME_BY_SUFFIX[suffix] ?? fallback
}

async function withSlot<T>(run: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT)
    await new Promise<void>(resolve => waiters.push(resolve))
  active++
  try {
    return await run()
  }
  finally {
    active--
    waiters.shift()?.()
  }
}

export function privateMediaCacheKey(repository: Pick<RepositoryIdentity, 'owner' | 'repo'>, sha: string): string {
  return `${repository.owner}/${repository.repo}/${sha}`
}

export function loadPrivateMediaUrl(
  repository: Pick<RepositoryIdentity, 'owner' | 'repo'>,
  image: Pick<UploadedImageModel, 'name' | 'sha'>,
): Promise<string | null> {
  const key = privateMediaCacheKey(repository, image.sha)
  const cached = cache.get(key)
  if (cached)
    return cached
  const task = withSlot(async () => {
    const result = await requestResult({
      url: `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/git/blobs/${encodeURIComponent(image.sha)}`,
      method: 'GET',
      responseType: 'blob',
      headers: { Accept: 'application/vnd.github.raw+json' },
    }, (value): value is Blob => value instanceof Blob)
    if (!result.ok) {
      cache.delete(key)
      return null
    }
    const blob = new Blob([result.data], { type: mediaMimeType(image.name, result.data.type) })
    return URL.createObjectURL(blob)
  })
  cache.set(key, task)
  return task
}

export function invalidatePrivateMedia(repository: Pick<RepositoryIdentity, 'owner' | 'repo'>, sha: string): void {
  const key = privateMediaCacheKey(repository, sha)
  const cached = cache.get(key)
  cache.delete(key)
  void cached?.then((url) => {
    if (url)
      URL.revokeObjectURL(url)
  })
}

/** 通过鉴权 blob 下载单个文件到本地。 */
export async function downloadPrivateMedia(
  repository: Pick<RepositoryIdentity, 'owner' | 'repo'>,
  image: Pick<UploadedImageModel, 'name' | 'sha'>,
): Promise<boolean> {
  const url = await loadPrivateMediaUrl(repository, image)
  if (!url)
    return false
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = image.name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  return true
}
