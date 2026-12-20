import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'article' | 'book' | 'web'
type Style = 'apa' | 'mla' | 'chicago' | 'gbt'

interface Entry {
  authors: string
  year: string
  title: string
  container: string
  volume: string
  issue: string
  pages: string
  publisher: string
  place: string
  url: string
  accessed: string
}

const EMPTY: Entry = {
  authors: '张三, 李四',
  year: '2024',
  title: '注意力机制在中文摘要生成中的应用',
  container: '中文信息学报',
  volume: '38',
  issue: '6',
  pages: '45-56',
  publisher: '科学出版社',
  place: '北京',
  url: 'https://example.com/article',
  accessed: '2026-12-20',
}

/** 把「张三, 李四」这类写法拆成姓与名，中文按整串当姓处理 */
function splitAuthors(source: string) {
  return source
    .split(/[,;，；]|\band\b|&/)
    .map(item => item.trim())
    .filter(Boolean)
    .map(name => {
      if (/[\u4e00-\u9fa5]/.test(name)) return { family: name, given: '', cn: true }
      const parts = name.split(/\s+/)
      if (parts.length === 1) return { family: name, given: '', cn: false }
      return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(' '), cn: false }
    })
}

function apaAuthors(list: ReturnType<typeof splitAuthors>) {
  if (!list.length) return ''
  const format = (item: { family: string; given: string; cn: boolean }) => {
    if (item.cn) return item.family
    const initials = item.given
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part[0].toUpperCase() + '.')
      .join(' ')
    return initials ? `${item.family}, ${initials}` : item.family
  }
  if (list.length === 1) return format(list[0])
  if (list.length <= 20) return list.slice(0, -1).map(format).join(', ') + ', & ' + format(list[list.length - 1])
  return list.slice(0, 19).map(format).join(', ') + ', ... ' + format(list[list.length - 1])
}

export default function CitationTool() {
  const toast = useToast()
  const [kind, setKind] = useState<Kind>('article')
  const [style, setStyle] = useState<Style>('apa')
  const [entry, setEntry] = useState<Entry>(EMPTY)

  const set = (key: keyof Entry) => (value: string) => setEntry(prev => ({ ...prev, [key]: value }))

  const citation = useMemo(() => {
    const authors = splitAuthors(entry.authors)
    const pages = entry.pages.replace(/[-–—]/g, '-')
    const volumeIssue = entry.issue ? `${entry.volume}(${entry.issue})` : entry.volume

    if (style === 'apa') {
      if (kind === 'article') {
        return `${apaAuthors(authors)} (${entry.year}). ${entry.title}. ${entry.container}${volumeIssue ? ', ' + volumeIssue : ''}${pages ? ', ' + pages : ''}.${entry.url ? ' ' + entry.url : ''}`
      }
      if (kind === 'book') {
        return `${apaAuthors(authors)} (${entry.year}). ${entry.title}. ${entry.publisher}.`
      }
      return `${apaAuthors(authors)} (${entry.year}). ${entry.title}. ${entry.container}. 取自 ${entry.accessed || '（访问日期）'}, 来自 ${entry.url}`
    }

    if (style === 'mla') {
      const names = authors.map(item => (item.cn ? item.family : `${item.family}, ${item.given}`)).join(', ')
      if (kind === 'article') {
        return `${names}. "${entry.title}." ${entry.container}, vol. ${entry.volume}${entry.issue ? ', no. ' + entry.issue : ''}, ${entry.year}, pp. ${pages}.`
      }
      if (kind === 'book') {
        return `${names}. ${entry.title}. ${entry.publisher}, ${entry.year}.`
      }
      return `${names}. "${entry.title}." ${entry.container}, ${entry.year}, ${entry.url}. 访问于 ${entry.accessed}.`
    }

    if (style === 'chicago') {
      const first = authors[0]
      const firstText = first ? (first.cn ? first.family : `${first.family}, ${first.given}`) : ''
      const rest = authors.slice(1).map(item => (item.cn ? item.family : `${item.given} ${item.family}`)).join(', ')
      const names = rest ? `${firstText}, and ${rest}` : firstText
      if (kind === 'article') {
        return `${names}. "${entry.title}." ${entry.container} ${entry.volume}${entry.issue ? ', no. ' + entry.issue : ''} (${entry.year}): ${pages}.`
      }
      if (kind === 'book') {
        return `${names}. ${entry.title}. ${entry.place}: ${entry.publisher}, ${entry.year}.`
      }
      return `${names}. "${entry.title}." ${entry.container}. 访问于 ${entry.accessed}. ${entry.url}.`
    }

    // GB/T 7714-2015
    const gbAuthors = authors
      .slice(0, 3)
      .map(item => (item.cn ? item.family : `${item.family} ${item.given}`))
      .join(', ')
    const more = authors.length > 3 ? ', 等' : ''
    if (kind === 'article') {
      return `${gbAuthors}${more}. ${entry.title}[J]. ${entry.container}, ${entry.year}${entry.volume ? ', ' + entry.volume : ''}${entry.issue ? '(' + entry.issue + ')' : ''}${pages ? ': ' + pages : ''}.`
    }
    if (kind === 'book') {
      return `${gbAuthors}${more}. ${entry.title}[M]. ${entry.place}: ${entry.publisher}, ${entry.year}.`
    }
    return `${gbAuthors}${more}. ${entry.title}[EB/OL]. (${entry.year}). [${entry.accessed}]. ${entry.url}.`
  }, [entry, kind, style])

  const styleName = style === 'apa' ? 'APA 7' : style === 'mla' ? 'MLA 9' : style === 'chicago' ? 'Chicago 17' : 'GB/T 7714-2015'

  const inText = useMemo(() => {
    const authors = splitAuthors(entry.authors)
    const first = authors[0]
    const label = first ? (first.cn ? first.family : first.family) : '作者'
    if (style === 'gbt') return `（${label} 等，${entry.year}）` 
    if (authors.length === 1) return `(${label}, ${entry.year})`
    if (authors.length === 2) {
      const second = authors[1].cn ? authors[1].family : authors[1].family
      return `(${label} & ${second}, ${entry.year})`
    }
    return `(${label} 等, ${entry.year})`
  }, [entry, style])

  return (
    <ToolLayout
      title="参考文献格式化"
      description="填一次信息，同时得到四种常用格式的条目与文中引用写法"
    >
      <Panel title="文献类型与格式">
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'article', label: '期刊论文' },
            { value: 'book', label: '图书' },
            { value: 'web', label: '网页' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          <Field label="引用格式">
            <Select
              value={style}
              onChange={value => setStyle(value as Style)}
              grow
              options={[
                { value: 'apa', label: 'APA 7' },
                { value: 'mla', label: 'MLA 9' },
                { value: 'chicago', label: 'Chicago 17' },
                { value: 'gbt', label: 'GB/T 7714-2015' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="文献信息">
        <Field label="作者" hint="多位用逗号分隔；英文写「Zhang San」会自动取末位为姓">
          <Input value={entry.authors} onChange={set('authors')} placeholder="张三, 李四" />
        </Field>
        <div className="grid2">
          <Field label="年份">
            <Input value={entry.year} onChange={set('year')} placeholder="2024" />
          </Field>
          <Field label="标题">
            <Input value={entry.title} onChange={set('title')} />
          </Field>
          {kind === 'article' && (
            <>
              <Field label="期刊名">
                <Input value={entry.container} onChange={set('container')} placeholder="中文信息学报" />
              </Field>
              <Field label="卷">
                <Input value={entry.volume} onChange={set('volume')} placeholder="38" />
              </Field>
              <Field label="期">
                <Input value={entry.issue} onChange={set('issue')} placeholder="6" />
              </Field>
              <Field label="页码">
                <Input value={entry.pages} onChange={set('pages')} placeholder="45-56" />
              </Field>
            </>
          )}
          {kind === 'book' && (
            <>
              <Field label="出版社">
                <Input value={entry.publisher} onChange={set('publisher')} placeholder="科学出版社" />
              </Field>
              <Field label="出版地">
                <Input value={entry.place} onChange={set('place')} placeholder="北京" />
              </Field>
            </>
          )}
          {kind === 'web' && (
            <>
              <Field label="站点名称">
                <Input value={entry.container} onChange={set('container')} placeholder="某某研究院" />
              </Field>
              <Field label="网址">
                <Input value={entry.url} onChange={set('url')} />
              </Field>
              <Field label="访问日期">
                <Input value={entry.accessed} onChange={set('accessed')} type="date" />
              </Field>
            </>
          )}
        </div>
      </Panel>

      <Panel title={`${styleName} 条目`}>
        <ResultBox value={citation} rows={4} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(citation)
              toast(ok ? '已复制条目' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制条目
          </Button>
        </div>
      </Panel>

      <Panel title="文中引用">
        <ResultBox value={inText} rows={2} />
      </Panel>

      <Panel title="格式差异速记">
        <table className="data-table">
          <thead>
            <tr>
              <th>要点</th>
              <th>APA 7</th>
              <th>MLA 9</th>
              <th>GB/T 7714</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['作者写法', '姓, 名首字母.', '姓, 全名', '姓 名，三人以上加「等」'],
              ['年份位置', '作者后括号', '靠后，随出版信息', '期刊后紧跟'],
              ['标题大小写', '句首大写', '标题式大写并加引号', '原样'],
              ['期刊卷期', '卷(期), 页码', 'vol. x, no. x, pp.', '卷(期): 页码'],
              ['文献类型标识', '无', '无', '[J] [M] [EB/OL]'],
            ].map(row => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td className="faint" style={{ fontSize: 12 }}>{row[1]}</td>
                <td className="faint" style={{ fontSize: 12 }}>{row[2]}</td>
                <td className="faint" style={{ fontSize: 12 }}>{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>期刊条目务必带上 DOI（有的话），APA 与 Chicago 都把 DOI 放在最后且不用「Retrieved from」。</li>
          <li>中文文献在英文期刊里通常需要译名与 `[in Chinese]` 标注，投稿前请按目标期刊要求补。</li>
          <li>GB/T 7714 的文献类型标识：期刊 [J]、专著 [M]、学位论文 [D]、会议录 [C]、电子资源 [EB/OL]。</li>
          <li>作者超过三位时，APA 全部列出（上限 20 位），GB/T 7714 只列前三位加「等」。</li>
          <li>网页引用一定要写访问日期，因为内容随时可能被修改或下线。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
