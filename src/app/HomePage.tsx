import type { ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools, getTool } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolDefinition } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import { useToolMemory, clearRecent } from '../shared/hooks/useToolMemory'
import ToolCard from '../shared/components/ToolCard'
import type { ShellContext } from './Shell'
import styles from './HomePage.module.css'

function SectionHead({
  title,
  count,
  sub,
  iconName,
  color,
  action,
}: {
  title: string
  count?: number
  sub?: string
  iconName?: string
  color?: string
  action?: ReactNode
}) {
  return (
    <div className={styles.sectionHead}>
      <div className={styles.sectionTitleWrap}>
        {iconName && (
          <span className={styles.sectionIcon} style={{ color, background: `${color}18` }}>
            <FontAwesomeIcon icon={icon(iconName)} />
          </span>
        )}
        <div>
          <h2 className={styles.sectionTitle}>
            {title}
            {typeof count === 'number' && <span className={styles.titleCount}>{count}</span>}
          </h2>
          {sub && <p className={styles.sectionSub}>{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export default function HomePage() {
  const { filtered, query, activeCategory, openPalette } = useOutletContext<ShellContext>()
  const { recent, favorites } = useToolMemory()

  const isFiltering = Boolean(query.trim()) || activeCategory !== '全部'
  const favoriteTools = favorites
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))
  const recentTools = recent
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))
  const usedCategories = CATEGORIES.filter((category) =>
    tools.some((tool) => tool.category === category),
  )

  const sections = CATEGORIES.map((category) => ({
    category,
    list: filtered.filter((tool) => tool.category === category),
  })).filter((section) => section.list.length > 0)

  return (
    <div className={styles.page}>
      {!isFiltering && (
        <section className={styles.hero}>
          <div className={styles.heroGrid} />
          <div className={styles.heroInner}>
            <span className={styles.heroBadge}>
              <FontAwesomeIcon icon={icon('shield')} />
              本地优先 · 联网工具会标注
            </span>
            <h1 className={styles.title}>
              {tools.length} 个顺手的小工具
              <br />
              <span className={styles.titleAccent}>打开即用，无需安装</span>
            </h1>
            <p className={styles.subtitle}>
              文本处理、编码转换、开发调试、密码学与日常计算，全部在浏览器内完成。
            </p>

            <button type="button" className={styles.heroSearch} onClick={openPalette}>
              <FontAwesomeIcon icon={icon('search')} />
              <span className={styles.heroSearchText}>搜索工具，例如 json、加密、时间戳…</span>
              <kbd className={styles.heroKbd}>⌘ K</kbd>
            </button>

            <div className={styles.heroStats}>
              <span className={styles.heroStat}>
                <strong>{tools.length}</strong> 个工具
              </span>
              <span className={styles.heroDot} />
              <span className={styles.heroStat}>
                <strong>{usedCategories.length}</strong> 个分类
              </span>
              <span className={styles.heroDot} />
              <span className={styles.heroStat}>
                <strong>0</strong> 次数据上传
              </span>
            </div>
          </div>
        </section>
      )}

      {!isFiltering && favoriteTools.length > 0 && (
        <section className={styles.block}>
          <SectionHead
            title="我的收藏"
            count={favoriteTools.length}
            sub="点击卡片右上角的星标可随时收藏或取消"
            iconName="star"
            color="#f59e0b"
          />
          <div className={styles.grid}>
            {favoriteTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>
      )}

      {!isFiltering && recentTools.length > 0 && (
        <section className={styles.block}>
          <SectionHead
            title="最近使用"
            sub="记录保留在本机浏览器中"
            iconName="history"
            color="#06b6d4"
            action={
              <button type="button" className={styles.textBtn} onClick={clearRecent}>
                <FontAwesomeIcon icon={icon('trash')} />
                清空
              </button>
            }
          />
          <div className={styles.chips}>
            {recentTools.map((tool) => (
              <Link key={tool.id} to={`/tool/${tool.id}`} className={styles.recentChip}>
                <span
                  className={styles.recentIcon}
                  style={{
                    color: tool.color || categoryColors[tool.category],
                    background: `${tool.color || categoryColors[tool.category]}16`,
                  }}
                >
                  <FontAwesomeIcon icon={icon(tool.icon)} />
                </span>
                {tool.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {isFiltering ? (
        <section className={styles.block}>
          <SectionHead
            title={query.trim() ? '搜索结果' : activeCategory}
            count={filtered.length}
            sub={
              query.trim()
                ? `与「${query.trim()}」相关的工具`
                : `${activeCategory}分类下的全部工具`
            }
            iconName={query.trim() ? 'search' : categoryIcons[activeCategory] ?? 'grip'}
            color={query.trim() ? '#6366f1' : categoryColors[activeCategory] ?? '#6366f1'}
          />
          {filtered.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <FontAwesomeIcon icon={icon('search')} />
              </span>
              <p className={styles.emptyTitle}>没有找到匹配的工具</p>
              <p className={styles.emptyHint}>换个关键词，或按 ⌘K 打开命令面板重新搜索</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {filtered.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </section>
      ) : (
        sections.map(({ category, list }) => (
          <section className={styles.block} key={category}>
            <SectionHead
              title={category}
              count={list.length}
              iconName={categoryIcons[category]}
              color={categoryColors[category]}
            />
            <div className={styles.grid}>
              {list.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
