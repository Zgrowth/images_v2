/**
 * Zero config PWA for Vite
 * Plugin: vite-plugin-pwa
 * https://github.com/antfu/vite-plugin-pwa
 */
import { VitePWA } from 'vite-plugin-pwa'

export default function configPWAPlugin() {
  return VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    manifest: {
      name: 'PicX 私有文件存储',
      short_name: 'PicX',
      description: '基于 GitHub 私有仓库的图片与文件存储，仅自己查看，不生成分享链接。',
      lang: 'zh-CN',
      theme_color: '#4975c6',
      background_color: '#f4f7fa',
      display: 'standalone',
      scope: './',
      start_url: './',
      icons: [
        {
          src: './logo.svg',
          sizes: 'any',
          type: 'image/svg+xml',
        },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,svg,webmanifest}'],
      skipWaiting: true,
    },
  })
}
