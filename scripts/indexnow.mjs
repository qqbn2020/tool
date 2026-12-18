import fs from 'node:fs'
import path from 'node:path'
import { getSiteUrl } from './lib/tools.mjs'

/**
 * 向 IndexNow 推送 URL，加速 Bing / Yandex / 必应等搜索引擎收录。
 * 用法：
 *   INDEXNOW_KEY=xxx node scripts/indexnow.mjs
 * CI 中会从 workflow env 注入 key 与 SITE_URL。
 */

const site = getSiteUrl()
const siteNoSlash = site.replace(/\/$/, '')
const key = process.env.INDEXNOW_KEY || ''
const host = new URL(site).hostname

if (!key) {
  console.error('[indexnow] 缺少 INDEXNOW_KEY 环境变量')
  process.exit(1)
}

const keyLocation = `${siteNoSlash}/${key}.txt`

// 优先从 dist/sitemap.xml 读取 URL，保证推送的正是已发布的页面
const sitemapPath = path.resolve('dist/sitemap.xml')
let urlList
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8')
  urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
} else {
  console.error('[indexnow] 找不到 dist/sitemap.xml，请先构建')
  process.exit(1)
}

const payload = {
  host,
  key,
  keyLocation,
  urlList,
}

const endpoints = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
]

async function push(endpoint) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  })
  return { status: res.status, text: await res.text() }
}

let success = false
for (const endpoint of endpoints) {
  try {
    const { status, text } = await push(endpoint)
    // IndexNow 接受 200/202；404/400 表示 key 校验失败或格式问题
    if (status === 200 || status === 202) {
      console.log(`[indexnow] 推送成功 ${endpoint} (${status}): ${urlList.length} 个 URL`)
      success = true
      break
    }
    console.warn(`[indexnow] ${endpoint} 返回 ${status}: ${text}`)
  } catch (e) {
    console.warn(`[indexnow] ${endpoint} 请求失败: ${e instanceof Error ? e.message : e}`)
  }
}

if (!success) {
  console.error('[indexnow] 所有端点推送失败')
  process.exit(1)
}
