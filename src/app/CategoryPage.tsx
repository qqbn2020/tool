import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory } from '../shared/types'
import { icon, categoryColors, categoryIcons } from '../shared/lib/icons'
import { PAGE_SIZE, categoryFromSlug, slugOf } from '../shared/lib/category'
import { usePageMeta, siteRoot, pageUrl } from '../shared/hooks/usePageMeta'
import ToolCard from '../shared/components/ToolCard'
import styles from './CategoryPage.module.css'

const BRAND = 'ToolHub 在线工具箱'

const CATEGORY_INTRO: Record<ToolCategory, string> = {
  文本: '文本统计、格式整理、对比与转换类工具，适合写稿、校对与数据处理',
  数学: '计算器、统计检验、几何与单位换算，复杂式子也能一步步算清楚',
  编码: 'Base64、编码转换、压缩与校验码，处理乱码和编码问题的常用工具',
  开发: 'JSON / YAML / SQL 格式化、正则、时间与配置生成，开发者日常调试用得上',
  图片: '缩放、加水印、格式转换与效果处理，图片不上传，全程在浏览器内完成',
  音视频: '字幕、转码、拼接与音频处理，基于本地 ffmpeg.wasm，文件不出本机',
  时间: '时间戳、时区、日期推算与倒计时，跨时区协作与排期对齐',
  生活: '记账、健康、家居与出行类小计算，日常拿不准的数字交给它',
  安全: '哈希、加密、密码与隐私自查，密钥与数据都只在本地参与运算',
}

export default function CategoryPage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()

  const category = slug === 'all' ? null : categoryFromSlug(slug)
  const isAll = slug === 'all'
  const label = isAll ? '全部工具' : category ?? ''

  const list = useMemo(() => {
    if (isAll) return tools
    if (!category) return []
    return tools.filter((tool) => tool.category === category)
  }, [category, isAll])

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const rawPage = Number(params.get('page') ?? '1')
  const page = Math.min(totalPages, Math.max(1, Number.isFinite(rawPage) ? Math.floor(rawPage) : 1))
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const color = isAll ? '#4f46e5' : categoryColors[category ?? '开发']
  const iconName = isAll ? 'grip' : categoryIcons[category ?? '开发']
  const path = isAll ? '' : `c/${slug}/`
  const pageTitle = isAll ? `全部 ${tools.length} 个在线工具` : `${label}在线工具（${list.length} 个）`
  const description = isAll
    ? `ToolHub 收录的 ${tools.length} 个纯前端在线工具，按分类浏览，全部在浏览器本地运行。`
    : `${label}分类共 ${list.length} 个在线工具：${CATEGORY_INTRO[category ?? '开发']}。免费、无需注册，数据不上传。`

  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `${label}在线工具 - ${BRAND}`,
        description,
        url: pageUrl(path),
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: list.length,
          itemListElement: list.slice(0, 30).map((tool, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: tool.name,
            url: pageUrl(`p/${tool.id}/`),
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: siteRoot() },
          { '@type': 'ListItem', position: 2, name: label, item: pageUrl(path) },
        ],
      },
    ],
    [label, description, list, path],
  )

  usePageMeta({
    title: pageTitle,
    description,
    path,
    jsonLd,
    robots: !isAll && !category ? 'noindex,follow' : undefined,
  })

  const goPage = (target: number) => {
    const next = new URLSearchParams(params)
    if (target <= 1) next.delete('page')
    else next.set('page', String(target))
    setParams(next, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const pageNumbers = useMemo(() => {
    const out: (number | 'gap')[] = []
    const push = (n: number | 'gap') => out.push(n)
    if (totalPages <= 9) {
      for (let i = 1; i <= totalPages; i++) push(i)
      return out
    }
    push(1)
    if (page > 3) push('gap')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) push(i)
    if (page < totalPages - 2) push('gap')
    push(totalPages)
    return out
  }, [page, totalPages])

  if (!isAll && !category) {
    return (
      <div className={styles.page}>
        <section className={styles.head}>
          <h1 className={styles.title}>没有这个分类</h1>
          <p className={styles.desc}>分类地址可能写错了，回首页看看全部工具。</p>
          <Link to="/" className={styles.backLink}>← 返回首页</Link>
        </section>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="面包屑">
        <Link to="/" className={styles.crumb}>首页</Link>
        <FontAwesomeIcon icon={icon('chevronRight')} className={styles.crumbSep} />
        <span className={styles.crumbCurrent}>{label}</span>
      </nav>

      <section className={styles.head} style={{ '--head-color': color } as CSSProperties}>
        <span className={styles.headIcon}>
          <FontAwesomeIcon icon={icon(iconName)} />
        </span>
        <div>
          <h1 className={styles.title}>
            {label}
            <span className={styles.headCount}>{list.length}</span>
          </h1>
          <p className={styles.desc}>
            {isAll ? '所有工具按分类分组，可按页浏览；也可以直接搜索工具名或关键词。' : CATEGORY_INTRO[category!]}
          </p>
        </div>
      </section>

      <section className={styles.grid}>
        {slice.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </section>

      {totalPages > 1 && (
        <nav className={styles.pager} aria-label="分类分页">
          <button type="button" className={styles.pageBtn} disabled={page === 1} onClick={() => goPage(page - 1)}>
            <FontAwesomeIcon icon={icon('chevronLeft')} />
            上一页
          </button>
          {pageNumbers.map((n, i) =>
            n === 'gap' ? (
              <span key={`gap-${i}`} className={styles.pageGap}>…</span>
            ) : (
              <button
                key={n}
                type="button"
                className={`${styles.pageNum} ${n === page ? styles.pageNumActive : ''}`}
                onClick={() => goPage(n)}
                aria-current={n === page ? 'page' : undefined}
              >
                {n}
              </button>
            ),
          )}
          <button type="button" className={styles.pageBtn} disabled={page === totalPages} onClick={() => goPage(page + 1)}>
            下一页
            <FontAwesomeIcon icon={icon('chevronRight')} />
          </button>
        </nav>
      )}

      {totalPages > 1 && (
        <p className={styles.pageHint}>
          第 {page} / {totalPages} 页，每页 {PAGE_SIZE} 个工具，共 {list.length} 个
        </p>
      )}

      <section className={styles.others}>
        <h2 className={styles.othersTitle}>其他分类</h2>
        <div className={styles.othersList}>
          {CATEGORIES.filter((item) => item !== category).map((item) => (
            <Link key={item} to={`/category/${slugOf(item)}`} className={styles.otherLink}>
              <FontAwesomeIcon icon={icon(categoryIcons[item])} />
              {item}
              <span>{tools.filter((tool) => tool.category === item).length}</span>
            </Link>
          ))}
          {!isAll && (
            <Link to="/category/all" className={styles.otherLink}>
              <FontAwesomeIcon icon={icon('grip')} />
              全部工具
              <span>{tools.length}</span>
            </Link>
          )}
        </div>
      </section>
    </div>
  )
}
