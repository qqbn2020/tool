import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolDefinition } from '../shared/types'
import { icon, categoryIcons } from '../shared/lib/icons'
import { slugOf } from '../shared/lib/category'
import { searchTools } from '../shared/lib/search'
import { useTheme } from '../shared/hooks/useTheme'
import CommandPalette from '../shared/components/CommandPalette'
import styles from './Shell.module.css'

export interface ShellContext {
  filtered: ToolDefinition[]
  query: string
  setQuery: (query: string) => void
  openPalette: () => void
}

export default function Shell() {
  const [query, setQuery] = useState('')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const location = useLocation()

  const filtered = useMemo(() => searchTools(tools, query), [query])

  const activeSlug = useMemo(() => {
    const match = /^\/(?:category|tool)\/([^/?#]+)/.exec(location.pathname)
    if (!match) return ''
    if (location.pathname.startsWith('/tool/')) {
      const id = match[1]
      const tool = tools.find((item) => item.id === id)
      return tool ? slugOf(tool.category) : ''
    }
    return match[1]
  }, [location.pathname])

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    tools.forEach((tool) => {
      map[tool.category] = (map[tool.category] || 0) + 1
    })
    return map
  }, [])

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
    setNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!navOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navOpen])

  const openPalette = () => setPaletteOpen(true)

  return (
    <div className={styles.app}>
      <aside
        className={`${styles.sidebar} ${navOpen ? styles.sidebarOpen : ''}`}
        aria-label="工具分类导航"
      >
        <div className={styles.sideTop}>
          <Link to="/" className={styles.brand} onClick={() => setQuery('')}>
            <span className={styles.logo}>
              <FontAwesomeIcon icon={icon('bolt')} />
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>ToolHub</span>
              <span className={styles.brandTag}>在线工具箱</span>
            </span>
          </Link>

          <button
            type="button"
            className={styles.searchTrigger}
            onClick={() => {
              openPalette()
              setNavOpen(false)
            }}
          >
            <FontAwesomeIcon icon={icon('search')} />
            <span className={styles.searchLabel}>搜索工具</span>
            <kbd className={styles.searchKbd}>⌘K</kbd>
          </button>
        </div>

        <nav className={styles.nav} aria-label="工具分类">
          <span className={styles.navLabel}>导航</span>
          <Link to="/" className={`${styles.navItem} ${activeSlug === '' ? styles.navActive : ''}`}>
            <FontAwesomeIcon icon={icon('bolt')} className={styles.navIcon} />
            <span className={styles.navText}>全部工具</span>
            <span className={styles.navCount}>{tools.length}</span>
          </Link>

          <span className={styles.navLabel}>分类</span>
          {CATEGORIES.map((category) => {
            const count = counts[category] || 0
            if (!count) return null
            const slug = slugOf(category)
            return (
              <Link
                key={category}
                to={`/category/${slug}`}
                className={`${styles.navItem} ${activeSlug === slug ? styles.navActive : ''}`}
              >
                <FontAwesomeIcon icon={icon(categoryIcons[category])} className={styles.navIcon} />
                <span className={styles.navText}>{category}</span>
                <span className={styles.navCount}>{count}</span>
              </Link>
            )
          })}
        </nav>

        <div className={styles.sideFoot}>
          <div className={styles.sideActions}>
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
          <span className={styles.sideHint}>
            <FontAwesomeIcon icon={icon('shield')} />
            本地运行 · {tools.length} 个工具
          </span>
        </div>
      </aside>

      {navOpen && (
        <button
          type="button"
          className={styles.overlay}
          onClick={() => setNavOpen(false)}
          aria-label="关闭导航"
        />
      )}

      <div className={styles.body}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.topIcon}
            onClick={() => setNavOpen(true)}
            aria-label="打开导航"
          >
            <FontAwesomeIcon icon={icon('bars')} />
          </button>
          <Link to="/" className={styles.topBrand}>
            <span className={styles.logoSmall}>
              <FontAwesomeIcon icon={icon('bolt')} />
            </span>
            ToolHub
          </Link>
          <button type="button" className={styles.topSearch} onClick={openPalette} aria-label="搜索工具">
            <FontAwesomeIcon icon={icon('search')} />
          </button>
          <button type="button" className={styles.topIcon} onClick={toggle} aria-label="切换主题">
            <FontAwesomeIcon icon={icon(theme === 'light' ? 'moon' : 'sun')} />
          </button>
        </header>

        <main className={styles.main}>
          <Outlet context={{ filtered, query, setQuery, openPalette } satisfies ShellContext} />
        </main>

        <footer className={styles.footer}>
          <div className={styles.footerInner}>
            <div className={styles.footerLeft}>
              <span className={styles.footerBrand}>
                <FontAwesomeIcon icon={icon('bolt')} />
                ToolHub
              </span>
              <span className={styles.footerText}>浏览器工具箱 · 本地优先，按需联网</span>
            </div>
            <div className={styles.footerRight}>
              <span className={styles.footerBadge}>
                <FontAwesomeIcon icon={icon('shield')} />
                隐私透明
              </span>
              <span className={styles.footerText}>{tools.length} 个工具</span>
            </div>
          </div>
        </footer>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
