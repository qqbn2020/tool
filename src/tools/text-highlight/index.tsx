import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default function TextHighlightTool() {
  const [text, setText] = useState('ToolHub 是一个纯前端工具箱，所有计算都在本地完成，数据不上传。')
  const [keywords, setKeywords] = useState('工具箱, 本地, 数据')
  const [color, setColor] = useState('#fde68a')
  const [caseMode, setCaseMode] = useState<'sensitive' | 'insensitive'>('insensitive')
  const [tag, setTag] = useState<'mark' | 'span'>('mark')
  const toast = useToast()

  const terms = useMemo(
    () => keywords.split(/[,，\n]/).map(item => item.trim()).filter(Boolean).sort((a, b) => b.length - a.length),
    [keywords],
  )

  const html = useMemo(() => {
    if (terms.length === 0) return escapeHtml(text)
    const escaped = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    const flags = caseMode === 'insensitive' ? 'gi' : 'g'
    const pattern = new RegExp(`(${escaped.join('|')})`, flags)
    return text
      .split('\n')
      .map(line => {
        const safe = escapeHtml(line)
        return safe.replace(pattern, match => {
          const style = tag === 'span' ? ` style="background:${color};padding:0 2px;border-radius:3px"` : ''
          return `<${tag}${style}>${match}</${tag}>`
        })
      })
      .join('\n')
  }, [text, terms, color, caseMode, tag])

  const stats = useMemo(() => {
    if (terms.length === 0) return { total: 0, perTerm: [] as Array<[string, number]> }
    const flags = caseMode === 'insensitive' ? 'gi' : 'g'
    const perTerm: Array<[string, number]> = terms.map(term => {
      const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
      return [term, (text.match(pattern) ?? []).length]
    })
    return { total: perTerm.reduce((sum, [, count]) => sum + count, 0), perTerm }
  }, [text, terms, caseMode])

  return (
    <ToolLayout
      title="关键词高亮"
      description="把关键词在文本里标出来并输出 HTML，适合做文档批注、SEO 关键词覆盖检查或截图标注。长词优先匹配，不会被短词拆碎。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={6} />
      </Panel>

      <Panel title="关键词">
        <Field label="关键词" hint="逗号或换行分隔，越长越优先">
          <Input value={keywords} onChange={setKeywords} placeholder="工具箱, 本地, 数据" />
        </Field>
        <div className="grid2">
          <Field label="高亮色">
            <Input value={color} onChange={setColor} placeholder="#fde68a" />
          </Field>
          <Field label="标签">
            <Segmented
              value={tag}
              onChange={value => setTag(value as 'mark' | 'span')}
              options={[
                { value: 'mark', label: 'mark' },
                { value: 'span', label: 'span + 内联样式' },
              ]}
            />
          </Field>
          <Field label="大小写">
            <Segmented
              value={caseMode}
              onChange={value => setCaseMode(value as 'sensitive' | 'insensitive')}
              options={[
                { value: 'insensitive', label: '忽略' },
                { value: 'sensitive', label: '区分' },
              ]}
            />
          </Field>
          <Field label="命中统计">
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="chip chip-ok mono">共 {stats.total} 处</span>
              {stats.perTerm.map(([term, count]) => (
                <span key={term} className="chip mono">{term}: {count}</span>
              ))}
            </div>
          </Field>
        </div>
      </Panel>

      <Panel
        title="HTML"
        action={
          <Button
            onClick={() => {
              void copyText(html)
              toast('已复制 HTML', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={html} rows={10} />
      </Panel>

      <Panel title="预览">
        <div
          style={{ padding: 14, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', lineHeight: 1.9 }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <div className="faint" style={{ marginTop: 8 }}>
          预览用 HTML 渲染；`mark` 标签在大多数站点会被浏览器默认加黄底，`span` 版本可带自定义颜色直接粘贴。
        </div>
      </Panel>
    </ToolLayout>
  )
}
