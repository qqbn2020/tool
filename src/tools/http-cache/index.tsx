import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'

type Kind = 'hashed' | 'html' | 'api' | 'image' | 'font' | 'no-store'

const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: 'hashed', label: '带 hash 的静态资源', hint: 'app.9f3c1a.js — 可以永久强缓存' },
  { value: 'html', label: 'HTML 文档', hint: '必须每次校验，否则用户永远看到旧页面' },
  { value: 'api', label: 'JSON 接口', hint: '短缓存 + 协商，避免脏数据' },
  { value: 'image', label: '图片 / 字体（不定长）', hint: '名字不变就中长缓存' },
  { value: 'font', label: '字体文件', hint: '一年缓存，需要 CORS 与正确 MIME' },
  { value: 'no-store', label: '隐私 / 登录态接口', hint: '完全不落盘' },
]

const RULES: Record<Kind, string[]> = {
  hashed: ['Cache-Control: public, max-age=31536000, immutable', 'ETag: "9f3c1a"  ← 可选，命中后只省一次 304 往返', 'Expires: 一年后（老客户端兼容）'],
  html: ['Cache-Control: no-cache', 'ETag: "页面内容哈希"', 'Last-Modified: 构建时间'],
  api: ['Cache-Control: private, max-age=0, must-revalidate', 'ETag: "数据哈希"', 'Vary: Accept-Encoding, Authorization'],
  image: ['Cache-Control: public, max-age=604800', 'ETag: "内容哈希"', 'Expires: 7 天后'],
  font: ['Cache-Control: public, max-age=31536000, immutable', 'Access-Control-Allow-Origin: *', 'Content-Type: font/woff2'],
  'no-store': ['Cache-Control: no-store, no-cache, must-revalidate, max-age=0', 'Pragma: no-cache', '（不要发 ETag，避免中间层缓存）'],
}

export default function HttpCacheTool() {
  const [kind, setKind] = useState<Kind>('hashed')
  const [maxAge, setMaxAge] = useState('31536000')

  const out = useMemo(() => {
    const lines = RULES[kind].map((line) => line.replace('max-age=31536000', `max-age=${maxAge}`).replace('max-age=604800', `max-age=${maxAge}`))
    const seconds = Number(maxAge) || 0
    const human = seconds >= 86400 ? `${(seconds / 86400).toFixed(1)} 天` : seconds >= 3600 ? `${(seconds / 3600).toFixed(1)} 小时` : `${seconds} 秒`
    return { lines, human, text: lines.filter((line) => !line.startsWith('（')).join('\n') }
  }, [kind, maxAge])

  const current = KINDS.find((item) => item.value === kind)

  return (
    <ToolLayout title="HTTP 缓存头生成" description="强缓存看 max-age，协商缓存看 ETag / Last-Modified；配错的典型症状是「发了新版用户还在用旧的」">
      <Panel title="资源类型">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="类型" inline>
            <Select
              value={kind}
              onChange={(value) => {
                setKind(value as Kind)
                setMaxAge(value === 'hashed' || value === 'font' ? '31536000' : value === 'image' ? '604800' : '0')
              }}
              options={KINDS.map((item) => ({ value: item.value, label: item.label }))}
              ariaLabel="资源类型"
            />
          </Field>
          <Field label="max-age（秒）" inline hint="31536000 = 1 年">
            <Input value={maxAge} onChange={setMaxAge} type="number" min={0} step={3600} ariaLabel="max-age" style={{ width: 140 }} />
          </Field>
          <div className="chip mono">{out.human}</div>
        </div>
        {current && <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>{current.hint}</p>}
      </Panel>

      <Panel title="响应头">
        <ResultBox value={out.text} rows={5} />
      </Panel>

      <Panel title="四种指令速查">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 180 }}>指令</th>
              <th>含义</th>
              <th style={{ width: 220 }}>典型用途</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="mono">max-age=N</td><td>未来 N 秒内直接用本地副本，不发请求（强缓存）</td><td>hash 资源、字体</td></tr>
            <tr><td className="mono">no-cache</td><td>可以存，但每次必须回源校验（协商缓存）</td><td>HTML、接口</td></tr>
            <tr><td className="mono">no-store</td><td>完全不许落盘，连内存缓存都不要</td><td>登录态、支付、隐私数据</td></tr>
            <tr><td className="mono">immutable</td><td>N 秒内即使刷新也不校验，省掉 F5 的 304</td><td>文件名带 hash 时</td></tr>
            <tr><td className="mono">stale-while-revalidate</td><td>过期后先给旧内容、后台再更新</td><td>可容忍秒级延迟的接口</td></tr>
          </tbody>
        </table>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => setMaxAge('0')}
          >
            一键改为不缓存
          </Button>
          <Button variant="ghost" onClick={() => setMaxAge('31536000')}>一键改为一年</Button>
        </div>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          CDN 常会把 <span className="mono">Cache-Control</span> 当唯一依据：如果源站发 <span className="mono">no-store</span>，部分 CDN 会直接不回源缓存，先在预发环境确认厂商行为。
        </p>
      </Panel>
    </ToolLayout>
  )
}
