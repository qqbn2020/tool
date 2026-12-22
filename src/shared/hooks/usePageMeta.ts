import { useEffect } from 'react'

const BRAND = 'ToolHub 在线工具箱'

/**
 * 首次加载时页面自带的 canonical 就是站根地址（index.html 里写死的绝对地址），
 * 在 usePageMeta 改写之前先取一份存下来，之后所有页面都基于它拼路径，避免重复追加。
 */
const INITIAL_CANONICAL =
  typeof document === 'undefined'
    ? ''
    : document.querySelector('link[rel="canonical"]')?.getAttribute('href')?.replace(/#.*$/, '') ?? ''

/** 站根地址（末尾带 /），不随当前页面 canonical 变化 */
export function siteRoot() {
  if (INITIAL_CANONICAL) {
    return INITIAL_CANONICAL.endsWith('/') ? INITIAL_CANONICAL : `${INITIAL_CANONICAL}/`
  }
  // 兜底：按 BASE_URL 推算（BASE_URL 可能是 '/'、'/tool/' 或 './'）
  const base = (import.meta.env.BASE_URL || '/').replace(/^\.?\//, '').replace(/\/$/, '')
  return base ? `${location.origin}/${base}/` : `${location.origin}/`
}

/** 把站内相对路径拼成绝对地址，path 传 '' 表示站根 */
export function pageUrl(path: string) {
  const root = siteRoot()
  const clean = path.replace(/^\.?\//, '').replace(/^\/+/, '')
  return clean ? `${root}${clean.endsWith('/') ? clean : `${clean}/`}` : root
}

interface PageMeta {
  /** 页面标题，不含品牌后缀 */
  title: string
  description: string
  /** 站内路径，用于 canonical 与 og:url，例如 c/dev/ 或 p/json-format/；传 '' 表示首页 */
  path: string
  keywords?: string[]
  /** 结构化数据，会覆盖页面上的 ld+json */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
  /** 页面级附加 meta，例如 robots: noindex */
  robots?: string
}

function upsertMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/** 按当前页面设置标题、描述、canonical、社交卡片与结构化数据 */
export function usePageMeta({ title, description, path, keywords, jsonLd, robots }: PageMeta) {
  useEffect(() => {
    const url = pageUrl(path)
    const fullTitle = title.includes(BRAND) ? title : `${title} - ${BRAND}`

    document.title = fullTitle
    upsertMeta('name', 'description', description)
    if (keywords?.length) upsertMeta('name', 'keywords', keywords.join(','))
    upsertMeta('name', 'robots', robots ?? 'index,follow')
    upsertLink('canonical', url)

    upsertMeta('property', 'og:type', 'website')
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:site_name', BRAND)
    upsertMeta('property', 'og:locale', 'zh_CN')
    upsertMeta('name', 'twitter:card', 'summary')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description)

    let script = document.getElementById('page-jsonld')
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script')
        script.id = 'page-jsonld'
        script.setAttribute('type', 'application/ld+json')
        document.head.appendChild(script)
      }
      script.textContent = JSON.stringify(jsonLd)
    } else if (script) {
      script.remove()
    }
  }, [title, description, path, robots, keywords, jsonLd])
}
