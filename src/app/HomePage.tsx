import { Link, useOutletContext } from 'react-router-dom'
import type { ToolDefinition } from '../shared/types'
import styles from './HomePage.module.css'

interface OutletCtx {
  filtered: ToolDefinition[]
  query: string
  activeCategory: string
}

function ToolCard({ tool }: { tool: ToolDefinition }) {
  return (
    <Link to={`/tool/${tool.id}`} className={styles.card}>
      <div className={styles.cardIcon}>{tool.icon}</div>
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>{tool.name}</div>
        <p className={styles.cardDesc}>{tool.description}</p>
        <span className={styles.cardCat}>{tool.category}</span>
      </div>
      <span className={styles.cardArrow}>→</span>
    </Link>
  )
}

export default function HomePage() {
  const { filtered, query, activeCategory } = useOutletContext<OutletCtx>()

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <h1 className={styles.h1}>全部工具</h1>
        <p className={styles.sub}>
          {query || activeCategory !== '全部'
            ? `找到 ${filtered.length} 个工具`
            : '所有工具均在浏览器本地运行，数据不会上传服务器'}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>⌕</div>
          <p>没有找到匹配的工具</p>
          <p className="muted">换个关键词或分类试试</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  )
}
