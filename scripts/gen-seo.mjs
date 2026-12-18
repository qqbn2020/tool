import fs from 'node:fs'
import path from 'node:path'
import { readTools, getSiteUrl, esc } from './lib/tools.mjs'

const dist = path.resolve('dist')
if (!fs.existsSync(dist)) {
  console.error('[seo] 找不到 dist，请先运行 vite build')
  process.exit(1)
}

const site = getSiteUrl()
const siteNoSlash = site.replace(/\/$/, '')
const tools = readTools()
const today = new Date().toISOString().slice(0, 10)

const BRAND = 'ToolHub 在线工具箱'

/** 生成 JSON-LD 结构化数据 */
function softwareSchema(tool) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${tool.name} - ${BRAND}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web Browser',
    description: tool.description,
    keywords: tool.keywords.join(', '),
    url: `${siteNoSlash}/#/tool/${tool.id}`,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'CNY',
    },
    publisher: { '@type': 'Organization', name: 'ToolHub' },
  }
}

/** 单个工具的 SEO 落地页 */
function landingHtml(tool) {
  const title = `${tool.name} - ${BRAND}`
  const canonical = `${siteNoSlash}/p/${tool.id}/`
  const appUrl = `${siteNoSlash}/#/tool/${tool.id}`
  const schema = JSON.stringify(softwareSchema(tool))
  const kw = esc(tool.keywords.join(', '))
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(tool.description)}。${esc(tool.keywords.join('、'))}。">
<meta name="keywords" content="${kw}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(tool.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(tool.description)}">
<meta name="robots" content="index,follow">
<link rel="icon" type="image/svg+xml" href="${siteNoSlash}/favicon.svg">
<script type="application/ld+json">${schema}</script>
<style>
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;background:#f5f6f8;color:#1d2129;line-height:1.7}
.wrap{max-width:720px;margin:0 auto;padding:48px 24px}
.badge{display:inline-block;font-size:12px;color:#2563eb;background:#eff4ff;padding:2px 10px;border-radius:12px}
h1{font-size:28px;margin:16px 0 8px;letter-spacing:-.02em}
p{color:#6b7280}
a.btn{display:inline-block;margin-top:20px;padding:12px 24px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600}
a.back{display:inline-block;margin-top:24px;color:#6b7280;font-size:13px}
.kw{font-size:12px;color:#9aa1ab;margin-top:24px}
</style>
</head>
<body>
<div class="wrap">
<span class="badge">${esc(tool.category)}工具</span>
<h1>${esc(tool.name)}</h1>
<p>${esc(tool.description)}</p>
<p>本工具完全在浏览器本地运行，无需上传数据，免费使用。</p>
<a class="btn" href="${appUrl}">立即使用 ${esc(tool.name)} →</a>
<div class="kw">关键词：${kw}</div>
<a class="back" href="${siteNoSlash}/#/">← 返回全部工具</a>
</div>
</body>
</html>`
}

/** 生成落地页 */
let count = 0
for (const tool of tools) {
  const dir = path.join(dist, 'p', tool.id)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), landingHtml(tool), 'utf8')
  count++
}

/** 生成 sitemap.xml */
const urls = [
  { loc: site, priority: '1.0', changefreq: 'weekly' },
  ...tools.map((t) => ({
    loc: `${siteNoSlash}/p/${t.id}/`,
    priority: '0.8',
    changefreq: 'monthly',
  })),
]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${esc(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n')}
</urlset>
`
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap, 'utf8')

/** 生成 robots.txt */
const robots = `User-agent: *
Allow: /

Sitemap: ${siteNoSlash}/sitemap.xml
`
fs.writeFileSync(path.join(dist, 'robots.txt'), robots, 'utf8')

console.log(`[seo] 已生成 ${count} 个落地页 + sitemap.xml + robots.txt（站点 ${site}）`)
