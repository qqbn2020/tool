import { useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { tools } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory } from '../shared/types'
import { useTheme } from '../shared/hooks/useTheme'
import styles from './Shell.module.css'

export default function Shell() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<ToolCategory | '全部'>('全部')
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

  return (
    <div className={styles.app}>
      <header className={styles.topbar}>
        <Link to="/" className={styles.brand}>
          <span className={styles.logo}>T</span>
          <span className={styles.brandName}>ToolHub</span>
          <span className={styles.brandTag}>在线工具箱</span>
        </Link>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon} aria-hidden="true" />
          <input
            className={styles.search}
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="搜索工具…"
            aria-label="搜索工具"
          />
        </div>
        <button className={styles.themeBtn} onClick={toggle} aria-label="切换主题" title="切换主题">
          {theme === 'light' ? '☾' : '☀'}
        </button>
      </header>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <nav className={styles.nav}>
            <button
              className={`${styles.navItem} ${activeCategory === '全部' ? styles.active : ''}`}
              onClick={() => setActiveCategory('全部')}
            >
              <span className={styles.navIcon}>▦</span> 全部工具
              <span className={styles.count}>{tools.length}</span>
            </button>
            <div className={styles.navLabel}>分类</div>
            {CATEGORIES.map((category) => {
              const count = tools.filter((t) => t.category === category).length
              return (
                <button
                  key={category}
                  className={`${styles.navItem} ${activeCategory === category ? styles.active : ''}`}
                  onClick={() => setActiveCategory(category)}
                >
                  <span className={styles.navIcon}>·</span> {category}
                  <span className={styles.count}>{count}</span>
                </button>
              )
            })}
          </nav>
          <div className={styles.sidebarFoot}>共 {tools.length} 个工具 · 纯本地运行</div>
        </aside>

        <main className={styles.main}>
          <Outlet context={{ filtered, query, activeCategory }} />
        </main>
      </div>
    </div>
  )
}
