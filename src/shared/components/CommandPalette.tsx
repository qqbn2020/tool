import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../../tools/registry'
import { icon, categoryIcons, categoryColors } from '../lib/icons'
import { searchTools } from '../lib/search'
import styles from './CommandPalette.module.css'

/** 全局命令面板：⌘K / Ctrl+K 唤起，上下键选择，回车跳转 */
export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const results = useMemo(() => searchTools(tools, query).slice(0, 9), [query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setIndex(0)
    const id = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(id)
  }, [open])

  useEffect(() => {
    setIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    node?.scrollIntoView({ block: 'nearest' })
  }, [index, open])

  if (!open) return null

  const go = (id: string) => {
    onClose()
    navigate(`/tool/${id}`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = results[index]
      if (target) go(target.id)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    }
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={styles.panel} role="dialog" aria-label="搜索工具">
        <div className={styles.searchRow}>
          <FontAwesomeIcon icon={icon('search')} className={styles.searchIcon} />
          <input
            ref={inputRef}
            className={styles.input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="搜索工具名称、关键词，例如 json / 加密 / 时间戳"
            aria-label="搜索工具"
          />
          <span className={styles.escHint}>ESC 关闭</span>
        </div>

        <div className={styles.list} ref={listRef}>
          {results.length === 0 ? (
            <div className={styles.empty}>没有匹配的工具，换个关键词试试</div>
          ) : (
            results.map((tool, itemIndex) => {
              const color = tool.color || categoryColors[tool.category] || '#4f46e5'
              return (
                <button
                  key={tool.id}
                  type="button"
                  data-index={itemIndex}
                  className={`${styles.item} ${itemIndex === index ? styles.active : ''}`}
                  style={{ '--tool-color': color } as CSSProperties}
                  onMouseEnter={() => setIndex(itemIndex)}
                  onClick={() => go(tool.id)}
                >
                  <span className={styles.itemIcon}>
                    <FontAwesomeIcon icon={icon(tool.icon)} />
                  </span>
                  <span className={styles.itemBody}>
                    <span className={styles.itemName}>{tool.name}</span>
                    <span className={styles.itemDesc}>{tool.description}</span>
                  </span>
                  <span className={styles.itemCat}>
                    <FontAwesomeIcon icon={icon(categoryIcons[tool.category])} />
                    {tool.category}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className={styles.footer}>
          <span className={styles.footItem}>
            <FontAwesomeIcon icon={icon('arrowsUpDown')} /> 选择
          </span>
          <span className={styles.footItem}>
            <FontAwesomeIcon icon={icon('enterKey')} /> 打开
          </span>
          <span className={styles.footCount}>{tools.length} 个工具</span>
        </div>
      </div>
    </div>
  )
}
