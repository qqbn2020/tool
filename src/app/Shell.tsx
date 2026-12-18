import { useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import { useTheme } from '../shared/hooks/useTheme'
import styles from './Shell.module.css'

export default function Shell() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<ToolCategory | '全部'>('全部')
  const [navOpen, setNavOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const location = useLocation()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tools.filter((tool) => {
      const matchCategory = activeCategory === '全部' || tool.category === activeCategory
      const matchQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      return matchCategory && matchQuery
    })
  }, [query, activeCategory])

  const onSearch = (value: string) => {
    setQuery(value)
    if (value && location.pathname !== '/') window.location.hash = '#/'
  }

  const pickCategory = (c: ToolCategory | '全部') => {
    setActiveCategory(c)
    setNavOpen(false)
  }

  return (
    <div className={styles.app}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <button
            className={`${styles.menuBtn} ${navOpen ? styles.menuActive : ''}`}
            onClick={() => setNavOpen((v) => !v)}
            aria-label="展开菜单"
          >
            <FontAwesomeIcon icon={icon('grip')} />
          </button>

          <Link to="/" className={styles.brand}>
            <span className={styles.logo}>
              <FontAwesomeIcon icon={icon('bolt')} />
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>ToolHub</span>
              <span className={styles.brandTag}>在线工具箱</span>
            </span>
          </Link>

          <div className={styles.searchWrap}>
            <FontAwesomeIcon icon={icon('search')} className={styles.searchIcon} />
            <input
              className={styles.search}
              value={query}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="搜索工具、关键词…"
              aria-label="搜索工具"
            />
            {query && (
              <button className={styles.clearBtn} onClick={() => onSearch('')} aria-label="清空搜索">
                <FontAwesomeIcon icon={icon('error')} />
              </button>
            )}
            <kbd className={styles.searchHint}>/</kbd>
          </div>

          <button className={styles.iconBtn} onClick={toggle} aria-label="切换主题" title="切换主题">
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
      </header>

      <div className={styles.layout}>
        {navOpen && <div className={styles.overlay} onClick={() => setNavOpen(false)} />}
        <aside className={`${styles.sidebar} ${navOpen ? styles.sidebarOpen : ''}`}>
          <nav className={styles.nav}>
            <button
              className={`${styles.navItem} ${activeCategory === '全部' ? styles.active : ''}`}
              onClick={() => pickCategory('全部')}
            >
              <span className={styles.navIcon} style={{ color: 'var(--primary)' }}>
                <FontAwesomeIcon icon={icon('grip')} />
              </span>
              <span className={styles.navLabelText}>全部工具</span>
              <span className={styles.count}>{tools.length}</span>
            </button>

            <div className={styles.navHeading}>分类</div>
            {CATEGORIES.map((category) => {
              const count = tools.filter((t) => t.category === category).length
              const color = categoryColors[category]
              return (
                <button
                  key={category}
                  className={`${styles.navItem} ${activeCategory === category ? styles.active : ''}`}
                  onClick={() => pickCategory(category)}
                >
                  <span className={styles.navIcon} style={{ color }}>
                    <FontAwesomeIcon icon={icon(categoryIcons[category])} />
                  </span>
                  <span className={styles.navLabelText}>{category}</span>
                  <span className={styles.count}>{count}</span>
                </button>
              )
            })}
          </nav>

          <div className={styles.sidebarFoot}>
            <div className={styles.footBadge}>
              <FontAwesomeIcon icon={icon('shield')} />
              <span>纯本地运行 · 数据不上云</span>
            </div>
            <div className={styles.footVersion}>{tools.length} 个工具 · v1.0</div>
          </div>
        </aside>

        <main className={styles.main}>
          <Outlet context={{ filtered, query, activeCategory }} />
        </main>
      </div>
    </div>
  )
}
