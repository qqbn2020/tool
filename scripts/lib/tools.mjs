import fs from 'node:fs'
import path from 'node:path'

/**
 * 从每个工具目录的 meta.ts 读取工具元数据。
 * 元数据文件是简单对象字面量，用正则提取即可，避免引入 TS 运行时依赖。
 */
const TOOLS_DIR = path.resolve('src/tools')

const grab = (src, re) => {
  const m = src.match(re)
  return m ? m[1] : ''
}

export function readTools() {
  if (!fs.existsSync(TOOLS_DIR)) return []
  const dirs = fs.readdirSync(TOOLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  const tools = []
  for (const dir of dirs) {
    const file = path.join(TOOLS_DIR, dir, 'meta.ts')
    if (!fs.existsSync(file)) continue
    const src = fs.readFileSync(file, 'utf8')
    const id = grab(src, /\bid:\s*'([^']+)'/)
    if (!id) continue

    const keywordsRaw = grab(src, /keywords:\s*\[([^\]]*)\]/)
    const keywords = keywordsRaw
      .split(',')
      .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)

    tools.push({
      id,
      name: grab(src, /\bname:\s*'([^']+)'/),
      category: grab(src, /\bcategory:\s*'([^']+)'/),
      description: grab(src, /\bdescription:\s*'([^']+)'/),
      keywords,
      icon: grab(src, /\bicon:\s*'([^']+)'/),
      order: Number(grab(src, /\border:\s*(\d+)/) || '999'),
    })
  }
  return tools.sort((a, b) => a.order - b.order)
}

/** 站点根 URL，末尾带斜杠。可通过环境变量覆盖 */
export function getSiteUrl() {
  const raw = process.env.SITE_URL || 'https://qqbn2020.github.io/tool/'
  return raw.endsWith('/') ? raw : `${raw}/`
}

/** HTML/XML 转义 */
export function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
