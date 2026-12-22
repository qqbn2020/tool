import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools, getTool } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory, ToolDefinition } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import { slugOf, seededSample } from '../shared/lib/category'
import { usePageMeta, siteRoot, pageUrl } from '../shared/hooks/usePageMeta'
import { useToolMemory, clearRecent } from '../shared/hooks/useToolMemory'
import ToolCard from '../shared/components/ToolCard'
import type { ShellContext } from './Shell'
import styles from './HomePage.module.css'

/** 首页每个分类展示的工具数（随机抽样，避免一次渲染近千张卡片） */
const PER_CATEGORY = 24

const BRAND = 'ToolHub 在线工具箱'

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
  const { filtered, query, setQuery } = useOutletContext<ShellContext>()
  const { recent, favorites } = useToolMemory()

  const searching = Boolean(query.trim())
  const favoriteTools = favorites
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))
  const recentTools = recent
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))
  const usedCategories = CATEGORIES.filter((category) =>
    tools.some((tool) => tool.category === category),
  )

  // 用「日期 + 分类」做种子，抽样结果一天内保持稳定，刷新页面不会跳来跳去
  const daySeed = useMemo(() => {
    const now = new Date()
    return Number(`${now.getFullYear()}${now.getMonth() + 1}${now.getDate()}`)
  }, [])

  const sections = useMemo(
    () =>
      CATEGORIES.map((category, index) => {
        const all = tools.filter((tool) => tool.category === category)
        return {
          category,
          total: all.length,
          list: seededSample(all, PER_CATEGORY, daySeed + index * 7919),
        }
      }).filter((section) => section.total > 0),
    [daySeed],
  )

  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND,
      alternateName: 'ToolHub',
      url: siteRoot(),
      description: `收录 ${tools.length} 个纯前端在线工具，涵盖文本、编码、开发、图片、音视频、时间、生活与安全，浏览器本地运行不上传数据。`,
      inLanguage: 'zh-CN',
      hasPart: CATEGORIES.map((category) => ({
        '@type': 'CollectionPage',
        name: `${category}在线工具`,
        url: pageUrl(`c/${slugOf(category)}/`),
      })),
    }),
    [],
  )

  usePageMeta({
    title: `${tools.length} 个在线工具 · 文本 / 开发 / 图片 / 音视频`,
    description: `ToolHub 收录 ${tools.length} 个纯前端在线工具：JSON 格式化、Base64、图片压缩、PDF 转换、字幕与音频处理、时间戳、单位换算与密码学工具。全部在浏览器本地运行，无需注册，数据不上传服务器。`,
    path: '',
    keywords: ['在线工具', '在线工具箱', '纯前端工具', 'PDF 工具', 'JSON 格式化', '图片压缩', '时间戳转换'],
    jsonLd: homeJsonLd,
  })

  const categorySection = (category: ToolCategory) => {
    const section = sections.find((item) => item.category === category)
    if (!section) return null
    return (
      <section className={styles.block} key={category}>
        <SectionHead
          title={category}
          count={section.total}
          iconName={categoryIcons[category]}
          color={categoryColors[category]}
          action={
            <Link to={`/category/${slugOf(category)}`} className={styles.moreLink}>
              查看全部 {section.total} 个
              <FontAwesomeIcon icon={icon('chevronRight')} />
            </Link>
          }
        />
        <div className={styles.grid}>
          {section.list.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </section>
    )
  }

  const searchField = (
    <div className={styles.heroSearch}>
      <FontAwesomeIcon icon={icon('search')} />
      <input
        className={styles.heroSearchInput}
        type="search"
        value={query}
        placeholder="搜索工具，例如 json、加密、时间戳…"
        aria-label="搜索工具"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('')
        }}
      />
      {query ? (
        <button
          type="button"
          className={styles.heroClear}
          onClick={() => setQuery('')}
          aria-label="清空搜索"
        >
          <FontAwesomeIcon icon={icon('trash')} />
        </button>
      ) : (
        <kbd className={styles.heroKbd}>⌘ K</kbd>
      )}
    </div>
  )

  return (
    <div className={styles.page}>
      {!searching && (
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
              文本处理、编码转换、开发调试、图片与音视频、日常计算与密码学，全部在浏览器内完成。
            </p>

            {searchField}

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

            <div className={styles.heroCats}>
              {CATEGORIES.map((category) => (
                <Link key={category} to={`/category/${slugOf(category)}`} className={styles.heroCat}>
                  <FontAwesomeIcon icon={icon(categoryIcons[category])} style={{ color: categoryColors[category] }} />
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {!searching && favoriteTools.length > 0 && (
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

      {!searching && recentTools.length > 0 && (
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

      {searching ? (
        <section className={styles.block}>
          <div className={styles.searchBar}>{searchField}</div>
          <SectionHead
            title="搜索结果"
            count={filtered.length}
            sub={`与「${query.trim()}」相关的工具`}
            iconName="search"
            color="#6366f1"
            action={
              <Link to="/category/all" className={styles.moreLink}>
                浏览全部工具
                <FontAwesomeIcon icon={icon('chevronRight')} />
              </Link>
            }
          />
          {filtered.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <FontAwesomeIcon icon={icon('search')} />
              </span>
              <p className={styles.emptyTitle}>没有找到匹配的工具</p>
              <p className={styles.emptyHint}>换个关键词，或点击分类浏览全部工具</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {filtered.slice(0, 120).map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
          {filtered.length > 120 && (
            <p className={styles.moreHint}>
              只显示前 120 个结果，共 {filtered.length} 个匹配；用更具体的关键词可以缩小范围。
            </p>
          )}
        </section>
      ) : (
        <>
          {sections.map((section) => categorySection(section.category))}
          <section className={styles.block}>
            <Link to="/category/all" className={styles.allEntry}>
              <FontAwesomeIcon icon={icon('grip')} />
              浏览全部 {tools.length} 个工具
              <FontAwesomeIcon icon={icon('chevronRight')} />
            </Link>
          </section>
        </>
      )}
    </div>
  )
}
