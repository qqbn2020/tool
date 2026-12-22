import { Suspense, useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { getTool, tools } from '../tools/registry'
import { icon, categoryColors, categoryIcons } from '../shared/lib/icons'
import { slugOf } from '../shared/lib/category'
import { usePageMeta, siteRoot, pageUrl } from '../shared/hooks/usePageMeta'
import { recordVisit, toggleFavorite, useToolMemory } from '../shared/hooks/useToolMemory'
import ToolCard from '../shared/components/ToolCard'
import NotFoundPage from './NotFoundPage'
import styles from './ToolPage.module.css'

export default function ToolPage() {
  const { id } = useParams()
  const tool = id ? getTool(id) : undefined
  const { favorites } = useToolMemory()

  useEffect(() => {
    if (tool) recordVisit(tool.id)
  }, [tool])

  const jsonLd = useMemo(() => {
    if (!tool) return undefined
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: `${tool.name} - ToolHub 在线工具箱`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web Browser',
        description: tool.description,
        keywords: tool.keywords.join(', '),
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
        publisher: { '@type': 'Organization', name: 'ToolHub' },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: siteRoot() },
          {
            '@type': 'ListItem',
            position: 2,
            name: `${tool.category}工具`,
            item: pageUrl(`c/${slugOf(tool.category)}/`),
          },
          { '@type': 'ListItem', position: 3, name: tool.name, item: pageUrl(`p/${tool.id}/`) },
        ],
      },
    ]
  }, [tool])

  usePageMeta({
    title: tool ? `${tool.name} - 免费在线工具` : '工具不存在',
    description: tool
      ? `${tool.description}。免费、无需注册，全程在浏览器本地运行，数据不上传服务器。`
      : '这个工具可能已经改名或下线了，回首页看看其他工具。',
    path: tool ? `p/${tool.id}/` : '',
    keywords: tool?.keywords,
    jsonLd,
    robots: tool ? undefined : 'noindex,follow',
  })

  if (!tool) return <NotFoundPage />

  const ToolComponent = tool.component
  const color = tool.color || categoryColors[tool.category] || '#4f46e5'
  const favorited = favorites.includes(tool.id)

  const siblings = tools.filter((item) => item.category === tool.category)
  const index = siblings.findIndex((item) => item.id === tool.id)
  const prev = siblings[(index - 1 + siblings.length) % siblings.length]
  const next = siblings[(index + 1) % siblings.length]
  const related = tools.filter((item) => item.category === tool.category && item.id !== tool.id).slice(0, 3)

  return (
    <div className={styles.page}>
      <div className={styles.topline}>
        <nav className={styles.breadcrumb} aria-label="面包屑">
          <Link to="/" className={styles.crumb}>
            <FontAwesomeIcon icon={icon('home')} />
            首页
          </Link>
          <FontAwesomeIcon icon={icon('chevronRight')} className={styles.crumbSep} />
          <Link to={`/category/${slugOf(tool.category)}`} className={styles.crumb}>
            {tool.category}
          </Link>
          <FontAwesomeIcon icon={icon('chevronRight')} className={styles.crumbSep} />
          <span className={styles.crumbCurrent}>{tool.name}</span>
        </nav>
        <button
          type="button"
          className={`${styles.favBtn} ${favorited ? styles.favActive : ''}`}
          onClick={() => toggleFavorite(tool.id)}
        >
          <FontAwesomeIcon icon={icon('star')} />
          {favorited ? '已收藏' : '收藏'}
        </button>
      </div>

      <header className={styles.header}>
        <span
          className={styles.headerIcon}
          style={{
            background: `linear-gradient(140deg, ${color}, ${color}bb)`,
            boxShadow: `0 10px 24px -12px ${color}`,
          }}
        >
          <FontAwesomeIcon icon={icon(tool.icon)} />
        </span>
        <div className={styles.headerBody}>
          <h1 className={styles.headerName}>{tool.name}</h1>
          <p className={styles.headerDesc}>{tool.description}</p>
        </div>
        <Link to="/" className={styles.backBtn}>
          <FontAwesomeIcon icon={icon('arrowLeft')} />
          返回
        </Link>
      </header>

      <Suspense
        fallback={
          <div className={styles.loading}>
            <FontAwesomeIcon icon={icon('rotate')} />
            加载工具中…
          </div>
        }
      >
        <ToolComponent />
      </Suspense>

      {siblings.length > 2 && (
        <nav className={styles.pager} aria-label="同分类工具切换">
          <Link to={`/tool/${prev.id}`} className={styles.pagerItem}>
            <span className={styles.pagerLabel}>
              <FontAwesomeIcon icon={icon('chevronLeft')} /> 上一个
            </span>
            <span className={styles.pagerName}>{prev.name}</span>
          </Link>
          <Link to={`/tool/${next.id}`} className={`${styles.pagerItem} ${styles.pagerRight}`}>
            <span className={styles.pagerLabel}>
              下一个 <FontAwesomeIcon icon={icon('chevronRight')} />
            </span>
            <span className={styles.pagerName}>{next.name}</span>
          </Link>
        </nav>
      )}

      {siblings.length === 2 && (
        <nav className={styles.pagerSingle} aria-label="同分类工具切换">
          <Link to={`/tool/${prev.id}`} className={styles.pagerItem}>
            <span className={styles.pagerLabel}>
              <FontAwesomeIcon icon={icon('exchange')} /> 同分类的另一个工具
            </span>
            <span className={styles.pagerName}>{prev.name}</span>
          </Link>
        </nav>
      )}

      {related.length > 0 && (
        <section className={styles.related}>
          <h2 className={styles.relatedTitle}>
            <FontAwesomeIcon icon={icon(categoryIcons[tool.category])} />
            {tool.category}分类的其他工具
            <Link to={`/category/${slugOf(tool.category)}`} className={styles.relatedMore}>
              查看 {tool.category}分类全部 {siblings.length} 个 →
            </Link>
          </h2>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <ToolCard key={item.id} tool={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
