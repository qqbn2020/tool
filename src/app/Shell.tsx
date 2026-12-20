import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory, ToolDefinition } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import { searchTools } from '../shared/lib/search'
import { useTheme } from '../shared/hooks/useTheme'
import CommandPalette from '../shared/components/CommandPalette'
import styles from './Shell.module.css'

export interface ShellContext {
  filtered: ToolDefinition[]
  query: string
  activeCategory: ToolCategory | '全部'
  setActiveCategory: (category: ToolCategory | '全部') => void
  openPalette: () => void
}

export default function Shell() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<ToolCategory | '全部'>('全部')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const location = useLocation()

  const filtered = useMemo(() => {
    const byCategory = tools.filter(
      (tool) => activeCategory === '全部' || tool.category === activeCategory,
    )
    return searchTools(byCategory, query)
  }, [query, activeCategory])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isMod = event.metaKey || event.ctrlKey
      if (isMod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((prev) => !prev)
        return
      }
      if (event.key === '/' && !paletteOpen) {
        const target = event.target as HTMLElement | null
        const tag = target?.tagName.toLowerCase()
        if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [paletteOpen])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const pickCategory = (category: ToolCategory | '全部') => {
    setActiveCategory(category)
    setQuery('')
    if (location.pathname !== '/') window.location.hash = '#/'
  }

  const openPalette = () => setPaletteOpen(true)

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand} onClick={() => setQuery('')}>
            <span className={styles.logo}>
              <FontAwesomeIcon icon={icon('bolt')} />
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>ToolHub</span>
              <span className={styles.brandTag}>在线工具箱</span>
            </span>
          </Link>

          <nav className={styles.tabs} aria-label="工具分类">
            <button
              type="button"
              className={`${styles.tab} ${activeCategory === '全部' ? styles.tabActive : ''}`}
              onClick={() => pickCategory('全部')}
            >
              全部
              <span className={styles.tabCount}>{tools.length}</span>
            </button>
            {CATEGORIES.map((category) => {
              const count = tools.filter((tool) => tool.category === category).length
              if (!count) return null
              return (
                <button
                  key={category}
                  type="button"
                  className={`${styles.tab} ${activeCategory === category ? styles.tabActive : ''}`}
                  style={{ '--tab-color': categoryColors[category] } as CSSProperties}
                  onClick={() => pickCategory(category)}
                >
                  <FontAwesomeIcon icon={icon(categoryIcons[category])} className={styles.tabIcon} />
                  {category}
                  <span className={styles.tabCount}>{count}</span>
                </button>
              )
            })}
          </nav>

          <div className={styles.actions}>
            <button type="button" className={styles.searchTrigger} onClick={openPalette}>
              <FontAwesomeIcon icon={icon('search')} />
              <span className={styles.searchLabel}>搜索工具</span>
              <kbd className={styles.searchKbd}>⌘K</kbd>
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={toggle}
              aria-label="切换主题"
              title={theme === 'light' ? '切换到暗色' : '切换到亮色'}
            >
              <FontAwesomeIcon icon={icon(theme === 'light' ? 'moon' : 'sun')} />
            </button>
            <a
              className={styles.iconBtn}
              href="https://github.com/qqbn2020/tool"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub 仓库"
              title="GitHub 仓库"
            >
              <FontAwesomeIcon icon={icon('enter')} />
            </a>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet
          context={{ filtered, query, activeCategory, setActiveCategory: pickCategory, openPalette } satisfies ShellContext}
        />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerLeft}>
            <span className={styles.footerBrand}>
              <FontAwesomeIcon icon={icon('bolt')} />
              ToolHub
            </span>
            <span className={styles.footerText}>纯前端在线工具箱 · 所有计算在浏览器本地完成</span>
          </div>
          <div className={styles.footerRight}>
            <span className={styles.footerBadge}>
              <FontAwesomeIcon icon={icon('shield')} />
              数据不上传
            </span>
            <span className={styles.footerText}>{tools.length} 个工具</span>
          </div>
        </div>
      </footer>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
