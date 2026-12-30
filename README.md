# images_v2

基于 GitHub **私有仓库**的图片与文件存储应用，自己看、无需分享。

本项目由 [PicX](https://github.com/XPoet/picx) 改造而来（AGPL-3.0，见 [LICENSE](./LICENSE)），去掉了图床分享能力：不生成外链、不复制链接、没有工具箱和水印。图片和普通文件原样存入私有仓库，预览通过带鉴权的 GitHub API 加载，下载也走鉴权通道。

## 仓库结构

- `master`：应用代码（本分支）
- `gh-pages`：构建后的静态站点，由 GitHub Actions 在推送 `master` 时自动部署
- 存储仓库：图片和文件实际存放的地方。登录时填写仓库名（默认 `images-private`），不存在时自动创建为**私有**仓库；已存在的公开仓库会被拒绝连接

## 使用

1. 启用 GitHub Pages：仓库 Settings → Pages → Source 选择 `gh-pages` 分支，保存后等待部署完成，打开 Pages 地址。
2. 登录：使用服务密码，或直接输入 GitHub Token。Token 需要能读写目标私有仓库：
   - Fine-grained token：选择目标存储仓库（或 All repositories），Contents 权限设为 Read and write；如果要让应用自动创建存储仓库，还需要 Administration 权限（创建仓库）。
   - Classic token：勾选 `repo`。
3. 上传图片或任意文件（单文件最大 30 MB），在管理页预览图片/视频、下载文件、重命名、移动和删除。

## 限制

- 私有仓库没有公开外链，图片不能贴到博客或 Markdown 里给别人看；这是设计取舍，换取只有自己可见。
- 预览加载的是原图（GitHub 不提供缩略图），图片很多或很大时管理页加载会慢一些；视频需要整段下载后才能播放。
- 单文件上限 30 MB（应用限制）；GitHub 仓库本身不适合存大量大文件，历史版本会一直占空间。
- Token 保存在浏览器本地存储中，请勿在不可信设备上登录。

## 开发

```bash
pnpm install
pnpm dev        # 本地开发
pnpm verify     # lint + style + typecheck + test + build
```

Node 版本见 `.nvmrc`（24）。
