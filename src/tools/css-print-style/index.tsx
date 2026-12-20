import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const HIDE_TARGETS: Array<[string, string]> = [
  ['nav, header, footer, aside', '导航、页头、页脚、侧栏'],
  ['.no-print', '标记了 .no-print 的元素'],
  ['video, audio, iframe', '视频、音频、嵌入框'],
  ['.ads, .advert', '广告位'],
  ['button, .btn', '按钮与操作区'],
]

export default function CssPrintStyleTool() {
  const [hide, setHide] = useState<string[]>(['nav, header, footer, aside', '.no-print'])
  const [links, setLinks] = useState<'on' | 'off'>('on')
  const [pageSize, setPageSize] = useState('A4')
  const [margin, setMargin] = useState('16mm')
  const [breakRule, setBreakRule] = useState<'on' | 'off'>('on')
  const [mono, setMono] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const css = useMemo(() => {
    const lines: string[] = ['@media print {']
    lines.push('  /* 页面尺寸与边距 */')
    lines.push(`  @page {`)
    lines.push(`    size: ${pageSize};`)
    lines.push(`    margin: ${margin};`)
    lines.push('  }')
    lines.push('')
    if (hide.length > 0) {
      lines.push('  /* 不参与打印的元素 */')
      for (const selector of hide) lines.push(`  ${selector} { display: none !important; }`)
      lines.push('')
    }
    lines.push('  /* 打印配色：白底黑字，去掉阴影与背景图 */')
    lines.push('  body {')
    lines.push('    background: #fff !important;')
    lines.push('    color: #000 !important;')
    lines.push('    font-size: 11pt;')
    lines.push('    line-height: 1.55;')
    lines.push('  }')
    lines.push('  * { box-shadow: none !important; text-shadow: none !important; }')
    lines.push('  a { color: #000; text-decoration: underline; }')
    if (links === 'on') lines.push('  a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 9pt; color: #555; word-break: break-all; }')
    lines.push('')
    if (breakRule === 'on') {
      lines.push('  /* 分页控制 */')
      lines.push('  h1, h2, h3 { break-after: avoid; page-break-after: avoid; }')
      lines.push('  table, figure, pre, blockquote { break-inside: avoid; page-break-inside: avoid; }')
      lines.push('  tr, img { break-inside: avoid; }')
      lines.push('  .page-break { break-before: page; page-break-before: always; }')
      lines.push('')
    }
    if (mono === 'on') {
      lines.push('  /* 代码与表格 */')
      lines.push('  pre, code { font-family: "Cascadia Mono", Consolas, monospace; font-size: 9.5pt; white-space: pre-wrap; }')
      lines.push('  table { border-collapse: collapse; width: 100%; }')
      lines.push('  th, td { border: 1px solid #999; padding: 4pt 6pt; }')
      lines.push('  thead { display: table-header-group; } /* 跨页重复表头 */')
      lines.push('')
    }
    lines.push('  /* 有时需要强制显示背景色 */')
    lines.push('  .print-color { print-color-adjust: exact; -webkit-print-color-adjust: exact; }')
    lines.push('}')
    return lines.join('\n')
  }, [hide, links, pageSize, margin, breakRule, mono])

  const toggle = (selector: string) => {
    setHide(prev => (prev.includes(selector) ? prev.filter(item => item !== selector) : [...prev, selector]))
  }

  return (
    <ToolLayout title="打印样式生成" description="网页直接打印常常缺边距、断行难看、链接丢失地址；这里生成一份 @media print 样式表，粘贴进项目即可。">
      <Panel title="页面">
        <div className="grid2">
          <Field label="纸张尺寸">
            <Input value={pageSize} onChange={setPageSize} placeholder="A4 / letter / A4 landscape" />
          </Field>
          <Field label="页边距">
            <Input value={margin} onChange={setMargin} placeholder="16mm" />
          </Field>
        </div>
      </Panel>

      <Panel title="打印时隐藏">
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {HIDE_TARGETS.map(([selector, label]) => (
            <label
              key={selector}
              className={hide.includes(selector) ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer' }}
              title={selector}
            >
              <input
                type="checkbox"
                checked={hide.includes(selector)}
                onChange={() => toggle(selector)}
                style={{ marginRight: 6 }}
              />
              {label}
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="细节">
        <div className="grid2">
          <Field label="链接后补全地址" hint="a[href]::after 输出完整 URL">
            <Segmented
              value={links}
              onChange={value => setLinks(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '补全' },
                { value: 'off', label: '不补' },
              ]}
            />
          </Field>
          <Field label="分页控制">
            <Segmented
              value={breakRule}
              onChange={value => setBreakRule(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '启用' },
                { value: 'off', label: '不要' },
              ]}
            />
          </Field>
          <Field label="代码与表格样式">
            <Segmented
              value={mono}
              onChange={value => setMono(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '启用' },
                { value: 'off', label: '不要' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="CSS"
        action={
          <Button
            onClick={() => {
              void copyText(css)
              toast('已复制打印样式', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={css} rows={26} />
      </Panel>
    </ToolLayout>
  )
}
