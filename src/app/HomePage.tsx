import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { tools, getTool } from '../tools/registry'
import { CATEGORIES } from '../shared/types'
import type { ToolCategory, ToolDefinition } from '../shared/types'
import { icon, categoryIcons, categoryColors } from '../shared/lib/icons'
import { slugOf, seededSample } from '../shared/lib/category'
import { usePageMeta, siteRoot, pageUrl } from '../shared/hooks/usePageMeta'
import { useToolMemory, clearRecent } from '../shared/hooks/useToolMemory'
import ToolCard from '../shared/components/ToolCard'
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
  const { recent, favorites } = useToolMemory()

  const favoriteTools = favorites
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))
  const recentTools = recent
    .map((id) => getTool(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool))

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

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>
        ToolHub 在线工具箱
        <span className={styles.pageTitleMeta}>{tools.length} 个纯前端工具 · 浏览器本地运行</span>
      </h1>

      {favoriteTools.length > 0 && (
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

      {recentTools.length > 0 && (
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

      {sections.map((section) => categorySection(section.category))}
      <section className={styles.block}>
        <Link to="/category/all" className={styles.allEntry}>
          <FontAwesomeIcon icon={icon('grip')} />
          浏览全部 {tools.length} 个工具
          <FontAwesomeIcon icon={icon('chevronRight')} />
        </Link>
      </section>
    </div>
  )
}
