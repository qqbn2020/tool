import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon, categoryIcons, categoryColors } from '../lib/icons'
import { toggleFavorite, useToolMemory } from '../hooks/useToolMemory'
import type { ToolDefinition } from '../types'
import styles from './ToolCard.module.css'

/** 首页与工具页共用的工具卡片 */
export default function ToolCard({ tool }: { tool: ToolDefinition }) {
  const { favorites } = useToolMemory()
  const favorited = favorites.includes(tool.id)
  const color = tool.color || categoryColors[tool.category] || '#4f46e5'

  return (
    <div className={styles.card} style={{ '--tool-color': color } as CSSProperties}>
      <Link to={`/tool/${tool.id}`} className={styles.link}>
        <span className={styles.icon}>
          <FontAwesomeIcon icon={icon(tool.icon)} />
        </span>
        <span className={styles.body}>
          <span className={styles.name}>{tool.name}</span>
          <span className={styles.desc}>{tool.description}</span>
          <span className={styles.meta}>
            <span className={styles.cat}>
              <FontAwesomeIcon icon={icon(categoryIcons[tool.category])} />
              {tool.category}
            </span>
          </span>
        </span>
        <span className={styles.arrow}>
          <FontAwesomeIcon icon={icon('arrowRight')} />
        </span>
      </Link>
      <button
        type="button"
        className={`${styles.star} ${favorited ? styles.starActive : ''}`}
        onClick={() => toggleFavorite(tool.id)}
        aria-label={favorited ? `取消收藏 ${tool.name}` : `收藏 ${tool.name}`}
        title={favorited ? '取消收藏' : '收藏'}
      >
        <FontAwesomeIcon icon={icon('star')} />
      </button>
    </div>
  )
}
