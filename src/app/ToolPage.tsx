import { Suspense, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { getTool, tools } from '../tools/registry'
import { icon, categoryColors, categoryIcons } from '../shared/lib/icons'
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
            工具列表
          </Link>
          <FontAwesomeIcon icon={icon('chevronRight')} className={styles.crumbSep} />
          <span className={styles.crumbMuted}>{tool.category}</span>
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
