import { CATEGORIES } from '../types'
import type { ToolCategory } from '../types'

/** 分类的 URL slug（同时在静态 SEO 页 /c/<slug>/ 中使用，保持一致） */
export const CATEGORY_SLUGS: Record<string, string> = {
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

export const slugOf = (category: ToolCategory): string => CATEGORY_SLUGS[category] ?? 'other'

export const categoryFromSlug = (slug: string): ToolCategory | null =>
  CATEGORIES.find((category) => CATEGORY_SLUGS[category] === slug) ?? null

/** 分类页每页条数 */
export const PAGE_SIZE = 48

/** 用日期做种子，让首页的分类抽样在一天内保持稳定 */
export function seededSample<T>(list: T[], count: number, seed: number): T[] {
  if (list.length <= count) return list
  const rand = mulberry32(seed)
  const pool = list.slice()
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
