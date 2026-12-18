import type { CSSProperties } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolDefinition } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import styles from './HomePage.module.css'

interface OutletCtx {
  filtered: ToolDefinition[]
  query: string
  activeCategory: string
}

function ToolCard({ tool }: { tool: ToolDefinition }) {
  const color = tool.color || categoryColors[tool.category] || '#4f46e5'
  return (
    <Link
      to={`/tool/${tool.id}`}
      className={styles.card}
      style={{ '--tool-color': color } as CSSProperties}
    >
      <div className={styles.cardTop}>
        <span className={styles.cardIcon}>
          <FontAwesomeIcon icon={icon(tool.icon)} />
        </span>
        <span className={styles.cardGo}>
          <FontAwesomeIcon icon={icon('arrowRight')} />
        </span>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>{tool.name}</div>
        <p className={styles.cardDesc}>{tool.description}</p>
      </div>
      <div className={styles.cardFoot}>
        <span className={styles.cardCat} style={{ color, background: `${color}14` }}>
          <FontAwesomeIcon icon={icon(categoryIcons[tool.category])} />
          {tool.category}
        </span>
      </div>
    </Link>
  )
}

export default function HomePage() {
  const { filtered, query, activeCategory } = useOutletContext<OutletCtx>()
  const isFiltering = Boolean(query) || activeCategory !== '全部'

  return (
    <div className={styles.page}>
      {!isFiltering && (
        <section className={styles.hero}>
          <div className={styles.heroGlow} />
          <div className={styles.heroContent}>
            <span className={styles.heroBadge}>
              <FontAwesomeIcon icon={icon('bolt')} />
              本地运行 · 隐私优先
            </span>
            <h1 className={styles.h1}>
              你的随身<span className={styles.gradientText}>在线工具箱</span>
            </h1>
            <p className={styles.sub}>
              {tools.length} 个实用工具，覆盖文本、编码、开发与密码学。
              <br />
              所有计算都在浏览器本地完成，数据永不上传。
            </p>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <strong>{tools.length}</strong>
                <span>实用工具</span>
              </div>
              <div className={styles.statDivider} />
              <div className={styles.stat}>
                <strong>{CATEGORIES.filter((c) => tools.some((t) => t.category === c)).length}</strong>
                <span>工具分类</span>
              </div>
              <div className={styles.statDivider} />
              <div className={styles.stat}>
                <strong>0</strong>
                <span>数据上传</span>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className={styles.sectionHead}>
        <div>
          <h2 className={styles.sectionTitle}>
            {isFiltering ? '搜索结果' : '全部工具'}
            <span className={styles.titleCount}>{filtered.length}</span>
          </h2>
          <p className={styles.sectionSub}>
            {isFiltering
              ? query
                ? `与「${query}」相关的工具`
                : `${activeCategory} 分类下的工具`
              : '点击任意工具即可开始使用'}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>
            <FontAwesomeIcon icon={icon('search')} />
          </div>
          <p className={styles.emptyTitle}>没有找到匹配的工具</p>
          <p className={styles.emptyHint}>换个关键词或分类试试</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}

      <footer className={styles.footer}>
        <FontAwesomeIcon icon={icon('heart')} />
        <span>ToolHub · 纯前端在线工具，本地处理更安心</span>
      </footer>
    </div>
  )
}
