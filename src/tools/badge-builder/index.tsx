import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const escapePart = (text: string): string =>
  text
    .trim()
    .replace(/-/g, '--')
    .replace(/_/g, '__')
    .replace(/ /g, '_')

const escapeText = (text: string): string => text.trim().replace(/-/g, '--').replace(/ /g, '_')

export default function BadgeBuilderTool() {
  const [label, setLabel] = useState('build')
  const [message, setMessage] = useState('passing')
  const [color, setColor] = useState('brightgreen')
  const [style, setStyle] = useState<'flat' | 'flat-square' | 'plastic' | 'for-the-badge' | 'social'>('flat')
  const [logo, setLogo] = useState('github')
  const [link, setLink] = useState('https://github.com/qqbn2020/tool')
  const [format, setFormat] = useState<'markdown' | 'html' | 'url'>('markdown')
  const toast = useToast()

  const out = useMemo(() => {
    const params = new URLSearchParams()
    if (style !== 'flat') params.set('style', style)
    if (logo.trim()) params.set('logo', logo.trim())
    params.set('logoColor', 'white')
    const query = params.toString()
    const url = `https://img.shields.io/badge/${escapePart(label) || 'label'}-${escapePart(message) || 'value'}-${color || 'blue'}${query ? `?${query}` : ''}`
    const alt = `${escapeText(label)}: ${escapeText(message)}`
    const target = link.trim() || '#'
    const markdown = `[![${alt}](${url})](${target})`
    const html = `<a href="${target}"><img src="${url}" alt="${alt}"></a>`
    return { url, markdown, html, body: format === 'markdown' ? markdown : format === 'html' ? html : url }
  }, [label, message, color, style, logo, link, format])

  const PRESETS: Array<[string, string, string]> = [
    ['license', 'MIT', 'green'],
    ['node', '>=20', '339933'],
    ['version', 'v2.4.1', 'blue'],
    ['coverage', '92%', 'yellowgreen'],
    ['stars', '1.2k', 'orange'],
    ['状态', '维护中', '0d9488'],
  ]

  return (
    <ToolLayout title="README 徽章生成" description="徽章本质就是一个 URL：拼好贴进 README 即可，点击还能跳转">
      <Panel title="内容">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="左侧标签" inline>
            <Input value={label} onChange={setLabel} ariaLabel="标签" />
          </Field>
          <Field label="右侧消息" inline>
            <Input value={message} onChange={setMessage} ariaLabel="消息" />
          </Field>
          <Field label="颜色" inline hint="颜色名或 6 位十六进制（不带 #）">
            <Input value={color} onChange={setColor} ariaLabel="颜色" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="logo" inline hint="simple-icons 名称，如 github、php、react">
            <Input value={logo} onChange={setLogo} ariaLabel="logo" />
          </Field>
          <Field label="点击跳转" inline>
            <Input value={link} onChange={setLink} ariaLabel="跳转地址" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map(([l, m, c]) => (
            <Button key={l} variant="ghost" onClick={() => { setLabel(l); setMessage(m); setColor(c) }}>
              {l}: {m}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', padding: '14px 16px', background: '#f1f5f9', borderRadius: 'var(--radius-sm)' }}>
          <img src={out.url} alt={`${label}: ${message}`} style={{ height: 26 }} />
          <span className="faint" style={{ fontSize: 12.5 }}>样式：{style}</span>
        </div>
        {!['flat'].includes(style) && (
          <p className="faint" style={{ marginTop: 8, fontSize: 12.5 }}>其他样式的效果就是上面的整体外形变化（方角、塑料渐变、大字全大写）</p>
        )}
      </Panel>

      <Panel
        title="输出"
        action={
          <Segmented
            value={format}
            onChange={(value) => setFormat(value as 'markdown' | 'html' | 'url')}
            options={[
              { value: 'markdown', label: 'Markdown' },
              { value: 'html', label: 'HTML' },
              { value: 'url', label: '裸 URL' },
            ]}
          />
        }
      >
        <ResultBox value={out.body} rows={3} />
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => copyText(out.body).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制输出</Button>
          <Button variant="ghost" onClick={() => copyText(out.url).then((ok) => toast(ok ? '已复制 URL' : '复制失败', ok ? 'success' : 'error'))}>复制 URL</Button>
        </div>
      </Panel>

      <Panel title="样式">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {(['flat', 'flat-square', 'plastic', 'for-the-badge', 'social'] as const).map((item) => (
            <Button key={item} variant={item === style ? 'primary' : 'ghost'} onClick={() => setStyle(item)}>{item}</Button>
          ))}
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          标签里的 <code className="mono">-</code> 要写成 <code className="mono">--</code>、空格写成 <code className="mono">_</code>（工具已自动转义）。
          徽章图片由 shields.io 渲染，README 首次加载时需要联网。
        </p>
      </Panel>
    </ToolLayout>
  )
}
