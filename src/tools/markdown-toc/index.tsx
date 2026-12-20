import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Heading {
  level: number
  text: string
  slug: string
  line: number
}

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/`|\*|_|~|\[|\]|\(|\)/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')

const collect = (source: string): Heading[] => {
  const lines = source.split('\n')
  const headings: Heading[] = []
  const used = new Map<string, number>()
  let inFence = false
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      return
    }
    if (inFence) return
    const match = /^(#{1,6})\s+(.*)$/.exec(line.trim())
    if (!match) return
    const text = match[2].replace(/#+\s*$/, '').trim()
    let slug = slugify(text)
    const count = used.get(slug) ?? 0
    used.set(slug, count + 1)
    if (count > 0) slug = `${slug}-${count}`
    headings.push({ level: match[1].length, text, slug, line: index + 1 })
  })
  return headings
}

const buildToc = (headings: Heading[], maxLevel: number, ordered: boolean): string => {
  const list = headings.filter((heading) => heading.level <= maxLevel)
  if (list.length === 0) return ''
  const baseLevel = Math.min(...list.map((heading) => heading.level))
  let counters: number[] = []
  const lines: string[] = []
  for (const heading of list) {
    const depth = heading.level - baseLevel
    counters = counters.slice(0, depth + 1)
    while (counters.length <= depth) counters.push(0)
    counters[depth] += 1
    for (let index = depth + 1; index < counters.length; index++) counters[index] = 0
    const indent = '  '.repeat(depth)
    const bullet = ordered ? `${counters[depth]}.` : '-'
    lines.push(`${indent}${bullet} [${heading.text}](#${heading.slug})`)
  }
  return lines.join('\n')
}

export default function MarkdownTocTool() {
  const [raw, setRaw] = useState(
    '# 工具箱说明\n\n## 为什么纯前端\n\n## 有哪些工具\n\n### 编码类\n\n### 数学类\n\n## 常见问题\n\n### 数据会上传吗\n\n```\n# 代码块里的井号不算标题\n```\n',
  )
  const [maxLevel, setMaxLevel] = useState('3')
  const [style, setStyle] = useState<'dash' | 'ordered'>('dash')
  const toast = useToast()

  const headings = useMemo(() => collect(raw), [raw])
  const toc = useMemo(() => buildToc(headings, Math.max(1, Math.min(6, Number(maxLevel) || 3)), style === 'ordered'), [headings, maxLevel, style])

  return (
    <ToolLayout title="Markdown 目录生成" description="自动扫标题生成锚点目录，层级缩进对齐，粘回文档开头就能用">
      <Panel
        title="Markdown 原文"
        action={
          <Button variant="ghost" onClick={() => copyText(toc).then((ok) => toast(ok ? '已复制目录' : '复制失败', ok ? 'success' : 'error'))}>
            复制目录
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={12} placeholder="# 标题" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="最大层级" inline hint="含该层">
            <Input value={maxLevel} onChange={setMaxLevel} type="number" min={1} max={6} ariaLabel="最大层级" />
          </Field>
          <Segmented
            value={style}
            onChange={setStyle}
            options={[
              { value: 'dash', label: '无序 -' },
              { value: 'ordered', label: '有序 1.' },
            ]}
          />
          <span className="faint">共 {headings.length} 个标题</span>
        </div>
      </Panel>

      <Panel title="目录">
        {toc ? <ResultBox value={toc} rows={10} /> : <p className="faint" style={{ margin: 0 }}>没有找到标题（行首 # 加空格才算）</p>}
        <p className="faint" style={{ marginTop: 10 }}>
          锚点按 GitHub 规则生成：小写、去掉标点、空格转连字符；同名标题自动加 -1、-2 后缀，和 GitHub 渲染结果一致。
        </p>
      </Panel>

      {headings.length > 0 && (
        <Panel title="标题结构">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>行</th>
                <th style={{ width: 70 }}>层级</th>
                <th>标题</th>
                <th style={{ width: 240 }}>锚点</th>
              </tr>
            </thead>
            <tbody>
              {headings.map((heading) => (
                <tr key={`${heading.line}-${heading.slug}`}>
                  <td className="faint">{heading.line}</td>
                  <td className="mono">H{heading.level}</td>
                  <td style={{ paddingLeft: 12 + (heading.level - 1) * 12 }}>{heading.text}</td>
                  <td className="mono faint">#{heading.slug}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
