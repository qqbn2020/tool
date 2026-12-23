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

/** 与 src/shared/lib/category.ts 保持一致 */
const CATEGORY_SLUGS = {
  文本: 'text',
  数学: 'math',
  编码: 'encode',
  开发: 'dev',
  图片: 'image',
  音视频: 'media',
  时间: 'time',
  生活: 'life',
  安全: 'security',
}

const CATEGORY_INTRO = {
  文本: '文本统计、格式整理、对比与转换类工具，适合写稿、校对与数据处理',
  数学: '计算器、统计检验、几何与单位换算，复杂式子也能算清楚',
  编码: 'Base64、编码转换、压缩与校验码，处理乱码和编码问题的常用工具',
  开发: 'JSON / YAML / SQL 格式化、正则、时间与配置生成，开发者日常调试用得上',
  图片: '缩放、加水印、格式转换与效果处理，图片不上传，全程在浏览器内完成',
  音视频: '字幕、转码、拼接与音频处理，基于本地 ffmpeg.wasm，文件不出本机',
  时间: '时间戳、时区、日期推算与倒计时，跨时区协作与排期对齐',
  生活: '记账、健康、家居与出行类小计算，日常拿不准的数字交给它',
  安全: '哈希、加密、密码与隐私自查，密钥与数据都只在本地参与运算',
}

const CATEGORIES = Object.keys(CATEGORY_SLUGS)
const byCategory = (name) => tools.filter((tool) => tool.category === name)

/** 静态页共用的样式与骨架 */
const PAGE_CSS = `
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;background:#f5f6f8;color:#1d2129;line-height:1.7}
.wrap{max-width:860px;margin:0 auto;padding:48px 24px}
.badge{display:inline-block;font-size:12px;color:#2563eb;background:#eff4ff;padding:2px 10px;border-radius:12px}
h1{font-size:28px;margin:16px 0 8px;letter-spacing:-.02em}
h2{font-size:18px;margin:32px 0 10px;letter-spacing:-.01em}
p{color:#6b7280}
a.btn{display:inline-block;margin-top:20px;padding:12px 24px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600}
a.back{display:inline-block;margin-top:24px;color:#6b7280;font-size:13px}
.kw{font-size:12px;color:#9aa1ab;margin-top:24px}
nav.crumb{font-size:13px;color:#6b7280}
nav.crumb a{color:#6b7280}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;margin:16px 0 0}
.card{display:block;padding:12px 14px;background:#fff;border:1px solid #e5e7eb;border-radius:10px;text-decoration:none;color:inherit}
.card:hover{border-color:#c7cdd6}
.card b{display:block;font-size:13.5px;color:#1d2129;font-weight:650}
.card span{display:block;font-size:12px;color:#8a919c;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cats{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.cats a{font-size:12.5px;color:#374151;border:1px solid #e5e7eb;background:#fff;border-radius:20px;padding:5px 12px;text-decoration:none}
`

function pageShell({ title, description, canonical, keywords, schema, body }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">` : ''}
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="robots" content="index,follow">
<link rel="icon" type="image/svg+xml" href="${siteNoSlash}/favicon.svg">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<style>${PAGE_CSS}</style>
</head>
<body>
<div class="wrap">
${body}
</div>
</body>
</html>`
}

const categoryLink = (name) => `${siteNoSlash}/c/${CATEGORY_SLUGS[name]}/`

const cardHtml = (tool) => `<a class="card" href="${siteNoSlash}/p/${tool.id}/"><b>${esc(tool.name)}</b><span>${esc(tool.description)}</span></a>`

/** 单个工具的落地页 */
function toolPage(tool) {
  const title = `${tool.name} - ${BRAND}`
  const canonical = `${siteNoSlash}/p/${tool.id}/`
  const description = `${tool.description}。免费、无需注册，全程在浏览器本地运行，数据不上传服务器。`
  const catLink = categoryLink(tool.category)
  const related = byCategory(tool.category).filter((item) => item.id !== tool.id).slice(0, 6)
  const siblings = byCategory(tool.category).length

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: title,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web Browser',
      description: tool.description,
      keywords: tool.keywords.join(', '),
      url: canonical,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
      publisher: { '@type': 'Organization', name: 'ToolHub' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: site },
        { '@type': 'ListItem', position: 2, name: `${tool.category}工具`, item: catLink },
        { '@type': 'ListItem', position: 3, name: tool.name, item: canonical },
      ],
    },
  ]

  const body = `<nav class="crumb"><a href="${site}">首页</a> / <a href="${catLink}">${esc(tool.category)}工具</a> / ${esc(tool.name)}</nav>
<span class="badge">${esc(tool.category)}工具</span>
<h1>${esc(tool.name)}</h1>
<p>${esc(tool.description)}</p>
<p>本工具完全在浏览器本地运行，无需上传数据，免费使用。</p>
<a class="btn" href="${siteNoSlash}/#/tool/${tool.id}">立即使用 ${esc(tool.name)} →</a>
<h2>${esc(tool.category)}分类的其他工具（共 ${siblings} 个）</h2>
<div class="grid">${related.map(cardHtml).join('\n')}</div>
<a class="back" href="${catLink}">查看${esc(tool.category)}分类全部工具 →</a>
<div class="kw">关键词：${esc(tool.keywords.join('、'))}</div>
<a class="back" href="${siteNoSlash}/#/">← 返回全部工具</a>`

  return pageShell({
    title,
    description,
    canonical,
    keywords: tool.keywords.join(', '),
    schema,
    body,
  })
}

/** 分类落地页：一次列出该分类全部工具，方便爬虫抓取与站内权重集中 */
function categoryPage(name) {
  const list = byCategory(name)
  const slug = CATEGORY_SLUGS[name]
  const title = `${name}在线工具大全（${list.length} 个）- ${BRAND}`
  const canonical = `${siteNoSlash}/c/${slug}/`
  const description = `${name}分类共 ${list.length} 个免费在线工具：${CATEGORY_INTRO[name]}。全部浏览器本地运行，无需注册，数据不上传。`

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${name}在线工具 - ${BRAND}`,
      description,
      url: canonical,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.map((tool, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: tool.name,
          url: `${siteNoSlash}/p/${tool.id}/`,
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: site },
        { '@type': 'ListItem', position: 2, name: `${name}工具`, item: canonical },
      ],
    },
  ]

  const others = CATEGORIES.filter((item) => item !== name)
  const body = `<nav class="crumb"><a href="${site}">首页</a> / ${esc(name)}工具</nav>
<h1>${esc(name)}在线工具（${list.length} 个）</h1>
<p>${esc(CATEGORY_INTRO[name])}。</p>
<p>全部工具免费、无需注册，在浏览器本地完成计算，数据不上传服务器。</p>
<a class="btn" href="${siteNoSlash}/#/category/${slug}">在应用中浏览${esc(name)}工具 →</a>
<div class="grid">${list.map(cardHtml).join('\n')}</div>
<h2>其他分类</h2>
<div class="cats">${others.map((item) => `<a href="${categoryLink(item)}">${esc(item)}（${byCategory(item).length}）</a>`).join('\n')}</div>
<a class="back" href="${siteNoSlash}/#/">← 返回首页</a>`

  return pageShell({ title, description, canonical, keywords: `${name}工具,${name}在线工具,在线工具箱`, schema, body })
}

let pages = 0
for (const tool of tools) {
  const dir = path.join(dist, 'p', tool.id)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), toolPage(tool), 'utf8')
  pages++
}

for (const name of CATEGORIES) {
  if (!byCategory(name).length) continue
  const dir = path.join(dist, 'c', CATEGORY_SLUGS[name])
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), categoryPage(name), 'utf8')
  pages++
}

/** sitemap.xml：首页 + 分类页 + 工具页 */
const urls = [
  { loc: site, priority: '1.0', changefreq: 'weekly' },
  ...CATEGORIES.filter((name) => byCategory(name).length).map((name) => ({
    loc: categoryLink(name),
    priority: '0.9',
    changefreq: 'weekly',
  })),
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

const robots = `User-agent: *
Allow: /

Sitemap: ${siteNoSlash}/sitemap.xml
`
fs.writeFileSync(path.join(dist, 'robots.txt'), robots, 'utf8')

/** 首页 index.html 里的工具数量写在 title / description / JSON-LD 中，构建后按实际数量同步 */
const homeIndex = path.join(dist, 'index.html')
if (fs.existsSync(homeIndex)) {
  const html = fs.readFileSync(homeIndex, 'utf8')
  const synced = html.replace(/\d+(?= 个纯前端)/g, String(tools.length))
  if (synced !== html) fs.writeFileSync(homeIndex, synced, 'utf8')
}

console.log(`[seo] 已生成 ${pages} 个静态页（${tools.length} 工具 + ${CATEGORIES.length} 分类）+ sitemap.xml + robots.txt（站点 ${site}）`)
