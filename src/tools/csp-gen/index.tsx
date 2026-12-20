import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const FIELDS: { key: keyof Sources; label: string; hint: string; fallback: string }[] = [
  { key: 'default', label: "default-src", hint: '其余指令的兜底', fallback: "'self'" },
  { key: 'script', label: 'script-src', hint: '脚本来源，最容易被 XSS 利用', fallback: "'self'" },
  { key: 'style', label: 'style-src', hint: '样式来源，开 unsafe-inline 会放宽很多', fallback: "'self' 'unsafe-inline'" },
  { key: 'img', label: 'img-src', hint: '图片，data: 常用于内联图标', fallback: "'self' data:" },
  { key: 'connect', label: 'connect-src', hint: 'fetch / XHR / WebSocket', fallback: "'self'" },
  { key: 'font', label: 'font-src', hint: '字体文件', fallback: "'self'" },
]

interface Sources {
  default: string
  script: string
  style: string
  img: string
  connect: string
  font: string
}

const MEANING: { name: string; text: string }[] = [
  { name: "default-src", text: '所有未单独声明的资源类型的默认来源' },
  { name: "script-src", text: 'JavaScript 来源；内联脚本需 nonce / hash 或 \'unsafe-inline\'' },
  { name: "style-src", text: 'CSS 来源；行内 style 属性同样受它约束' },
  { name: "img-src", text: '图片、favicon、canvas 引用图' },
  { name: "connect-src", text: 'fetch、XHR、WebSocket、EventSource 的目标地址' },
  { name: "font-src", text: 'Web 字体文件来源' },
  { name: "frame-ancestors", text: '谁可以 iframe 本页，替代 X-Frame-Options' },
  { name: "base-uri", text: '限制 <base> 标签，防止相对路径被劫持' },
  { name: "form-action", text: '表单可以提交到哪些地址' },
]

export default function CspGenTool() {
  const [sources, setSources] = useState<Sources>({
    default: "'self'",
    script: "'self'",
    style: "'self' 'unsafe-inline'",
    img: "'self' data:",
    connect: "'self'",
    font: "'self'",
  })
  const [frameAncestors, setFrameAncestors] = useState("'none'")
  const [formAction, setFormAction] = useState("'self'")
  const [baseUri, setBaseUri] = useState("'self'")
  const [upgrade, setUpgrade] = useState(true)
  const [report, setReport] = useState('')
  const toast = useToast()

  const policy = useMemo(() => {
    const parts: string[] = []
    FIELDS.forEach((field) => {
      const value = sources[field.key].trim()
      if (value) parts.push(`${field.label} ${value}`)
    })
    if (baseUri.trim()) parts.push(`base-uri ${baseUri.trim()}`)
    if (formAction.trim()) parts.push(`form-action ${formAction.trim()}`)
    if (frameAncestors.trim()) parts.push(`frame-ancestors ${frameAncestors.trim()}`)
    if (upgrade) parts.push('upgrade-insecure-requests')
    if (report.trim()) parts.push(`report-uri ${report.trim()}`)
    return parts.join('; ')
  }, [baseUri, formAction, frameAncestors, report, sources, upgrade])

  const canInline = sources.script.includes("'unsafe-inline'")
  const hasWildcard = Object.values(sources).some((value) => value.includes('*'))

  return (
    <ToolLayout title="CSP 内容安全策略生成" description="CSP 是浏览器端最后一道 XSS 防线：先上 Content-Security-Policy-Report-Only 收报告，再切正式策略">
      <Panel title="指令来源">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label} hint={field.hint}>
              <Input
                value={sources[field.key]}
                onChange={(value) => setSources((prev) => ({ ...prev, [field.key]: value }))}
                placeholder={field.fallback}
                ariaLabel={field.label}
                style={{ minWidth: 220 }}
              />
            </Field>
          ))}
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
          <Field label="frame-ancestors" hint="'none' 表示禁止被嵌套">
            <Input value={frameAncestors} onChange={setFrameAncestors} ariaLabel="frame-ancestors" style={{ minWidth: 180 }} />
          </Field>
          <Field label="form-action">
            <Input value={formAction} onChange={setFormAction} ariaLabel="form-action" style={{ minWidth: 160 }} />
          </Field>
          <Field label="base-uri">
            <Input value={baseUri} onChange={setBaseUri} ariaLabel="base-uri" style={{ minWidth: 140 }} />
          </Field>
          <Field label="report-uri" hint="可选，收集违规报告">
            <Input value={report} onChange={setReport} ariaLabel="report-uri" style={{ minWidth: 220 }} placeholder="/csp-report" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button variant={upgrade ? 'primary' : 'ghost'} onClick={() => setUpgrade((prev) => !prev)}>
            {upgrade ? '✓ ' : ''}upgrade-insecure-requests
          </Button>
        </div>
      </Panel>

      <Panel
        title="策略"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(policy)
              toast(ok ? '已复制策略' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={policy} rows={4} />
        <ResultBox value={`Content-Security-Policy-Report-Only: ${policy}`} rows={2} />
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          meta 写法：<span className="mono">&lt;meta http-equiv="Content-Security-Policy" content="…"&gt;</span>。meta 不支持 report-uri / frame-ancestors，需要这两项只能走响应头。
        </p>
      </Panel>

      <Panel title="检查">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 200 }}>内联脚本</td>
              <td>{canInline ? '允许（unsafe-inline），XSS 防护会大打折扣，建议改用 nonce' : '禁止，内联脚本必须带 nonce 或 hash'}</td>
            </tr>
            <tr>
              <td>通配符来源</td>
              <td>{hasWildcard ? '存在 *，等于对该类资源放弃限制' : '无 * 通配，粒度较细'}</td>
            </tr>
            <tr>
              <td>被嵌套</td>
              <td>{frameAncestors.trim() === "'none'" ? '禁止被 iframe（最安全）' : `允许 ${frameAncestors}`}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="指令速查">
        <table className="data-table">
          <tbody>
            {MEANING.map((item) => (
              <tr key={item.name}>
                <td className="mono" style={{ width: 180 }}>{item.name}</td>
                <td>{item.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
