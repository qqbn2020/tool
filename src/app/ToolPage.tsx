import { Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { getTool } from '../tools/registry'
import { icon, categoryColors } from '../shared/lib/icons'
import NotFoundPage from './NotFoundPage'
import styles from './ToolPage.module.css'

export default function ToolPage() {
  const { id } = useParams()
  const tool = id ? getTool(id) : undefined

  if (!tool) return <NotFoundPage />

  const ToolComponent = tool.component
  const color = tool.color || categoryColors[tool.category] || '#4f46e5'

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <FontAwesomeIcon icon={icon('arrowLeft')} />
        返回工具列表
      </Link>
      <div className={styles.toolHeader}>
        <span className={styles.toolIcon} style={{ background: `linear-gradient(135deg, ${color}, ${color}bb)` }}>
          <FontAwesomeIcon icon={icon(tool.icon)} />
        </span>
        <div>
          <h1 className={styles.toolName}>{tool.name}</h1>
          <span className={styles.toolCat} style={{ color }}>{tool.category}工具</span>
        </div>
      </div>
      <Suspense fallback={<div className={styles.loading}><FontAwesomeIcon icon={icon('rotate')} /> 加载工具中…</div>}>
        <ToolComponent />
      </Suspense>
    </div>
  )
}
