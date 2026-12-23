import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { formatBytes, formatMs, parseHar, toCurl } from './har'

type Filter = 'all' | 'slow' | 'error' | 'api'

export default function HarInspectTool() {
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<number | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const toast = useToast()

  const report = useMemo(() => {
    if (!text.trim()) return null
    try {
      return { ok: true as const, data: parseHar(text) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [text])

  const rows = useMemo(() => {
    if (!report || !report.ok) return []
    const list = report.data.entries
    const lower = keyword.trim().toLowerCase()
    return list.filter((entry) => {
      if (filter === 'slow' && entry.time < 500) return false
      if (filter === 'error' && !(entry.status >= 400 || entry.error)) return false
      if (filter === 'api' && !/json|xml|javascript/i.test(entry.type)) return false
      if (!lower) return true
      return entry.url.toLowerCase().includes(lower) || entry.host.toLowerCase().includes(lower)
    })
  }, [report, keyword, filter])

  const current = useMemo(() => {
    if (!report || !report.ok || selected === null) return null
    return report.data.entries.find((entry) => entry.index === selected) ?? null
  }, [report, selected])

  const pickFile = async (file: File | null | undefined) => {
    if (!file) return
    if (file.size > 40 * 1024 * 1024) {
      setError('这个 HAR 超过 40MB，浏览器解析会很卡，建议先在 DevTools 里过滤后重新导出')
      return
    }
    const content = await file.text()
    setText(content)
    setError('')
    setSelected(null)
  }

  const copyCurl = async () => {
    if (!current) return
    const ok = await copyText(toCurl(current))
    toast(ok ? '已复制 cURL' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="HAR 抓包分析" description="把 DevTools 导出的 .har 拖进来，看体积最大的域名、最慢的请求和报错请求，一条命令复制成 cURL">
      <Panel title="选择或粘贴 HAR">
        <input
          ref={fileRef}
          type="file"
          accept=".har,application/json"
          style={{ display: 'none' }}
          onChange={(event) => {
            void pickFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Button onClick={() => fileRef.current?.click()}>选择 .har 文件</Button>
          <Button variant="ghost" onClick={() => { setText(''); setSelected(null); setError('') }}>
            清空
          </Button>
          <span className="faint" style={{ fontSize: 12 }}>
            文件只在本地解析，不会上传
          </span>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="或者直接粘贴 HAR JSON" hint="Chrome DevTools → Network → 右键 → Save all as HAR with content">
            <TextBox value={text} onChange={setText} rows={6} mono placeholder='{"log":{"entries":[…]}}' />
          </Field>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger)' }}>{error}</div>}
        {report && !report.ok && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger)' }}>{report.error}</div>}
      </Panel>

      {report && report.ok && (
        <Panel title="总览">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="chip">{report.data.entries.length} 个请求</span>
            <span className="chip">{report.data.groups.length} 个域名</span>
            <span className="chip">传输 {formatBytes(report.data.totalSize)}</span>
            <span className="chip">累计耗时 {formatMs(report.data.totalTime)}</span>
            <span className={report.data.errorCount ? 'chip chip-warn' : 'chip chip-ok'}>{report.data.errorCount} 个失败/4xx/5xx</span>
          </div>
          <div style={{ marginTop: 14, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>域名</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>请求</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>体积</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>累计耗时</th>
                </tr>
              </thead>
              <tbody>
                {report.data.groups.slice(0, 15).map((group) => (
                  <tr key={group.host} style={{ borderTop: '1px solid var(--line)' }}>
                    <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{group.host}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>{group.count}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatBytes(group.size)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatMs(group.time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {report && report.ok && (
        <Panel title="请求列表">
          <div className="grid2" style={{ marginBottom: 12 }}>
            <Field label="过滤 URL / 域名">
              <Input value={keyword} onChange={setKeyword} placeholder="api 或 example.com" ariaLabel="过滤关键字" />
            </Field>
            <Field label="只看">
              <Select
                value={filter}
                onChange={(value) => setFilter(value as Filter)}
                options={[
                  { value: 'all', label: '全部请求' },
                  { value: 'slow', label: '慢请求（≥500ms）' },
                  { value: 'error', label: '失败 / 4xx / 5xx' },
                  { value: 'api', label: 'JSON / XML / JS' },
                ]}
              />
            </Field>
          </div>
          <div className="faint" style={{ fontSize: 12, marginBottom: 8 }}>
            共 {rows.length} 条，点一行看详情
          </div>
          <div style={{ overflowX: 'auto', maxHeight: 420, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>状态</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>方法</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>URL</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>类型</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>耗时</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>体积</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 500).map((entry) => (
                  <tr
                    key={entry.index}
                    onClick={() => setSelected(entry.index)}
                    style={{ borderTop: '1px solid var(--line)', cursor: 'pointer', background: selected === entry.index ? 'rgba(8,145,178,0.08)' : undefined }}
                  >
                    <td style={{ padding: '6px 8px', color: entry.status >= 400 || entry.error ? 'var(--danger)' : undefined }}>
                      {entry.status || (entry.error ? '失败' : '—')}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px' }}>{entry.method}</td>
                    <td className="mono" style={{ padding: '6px 8px', maxWidth: 420, wordBreak: 'break-all' }} title={entry.url}>
                      {entry.host + entry.path}
                    </td>
                    <td className="faint" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{entry.type || '—'}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatMs(entry.time)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatBytes(entry.size)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 500 && <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>只渲染前 500 条，请用过滤缩小范围</div>}
        </Panel>
      )}

      {current && (
        <Panel
          title="请求详情"
          action={
            <div className="row">
              <Button variant="ghost" onClick={() => void copyCurl()}>复制 cURL</Button>
              <Button variant="ghost" onClick={() => setSelected(null)}>收起</Button>
            </div>
          }
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{current.method}</span>
            <span className="chip">{current.status || '无状态'}</span>
            <span className="chip">{formatMs(current.time)}</span>
            <span className="chip">{formatBytes(current.size)}</span>
          </div>
          <ResultBox value={current.url} rows={2} />
          <div className="grid2" style={{ marginTop: 12 }}>
            <Field label="请求头">
              <ResultBox value={current.reqHeaders.map(([name, value]) => name + ': ' + value).join('\n')} rows={8} />
            </Field>
            <Field label="响应头">
              <ResultBox value={current.resHeaders.map(([name, value]) => name + ': ' + value).join('\n')} rows={8} />
            </Field>
          </div>
          {current.postData && (
            <div style={{ marginTop: 12 }}>
              <Field label="请求体">
                <ResultBox value={current.postData} rows={6} />
              </Field>
            </div>
          )}
          {current.error && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger)' }}>{current.error}</div>}
        </Panel>
      )}

      {report && report.ok && report.data.warnings.length > 0 && (
        <Panel title="解析提示">
          <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
            {report.data.warnings.slice(0, 20).map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>只解析 HAR 1.2 的 log.entries，全程在浏览器内存里，文件不会上传；超过 40MB 会提示先在 DevTools 里过滤再导出。</li>
          <li>体积取 <span className="mono">content.size</span>，缺失时退回 <span className="mono">bodySize</span>；如果导出时没勾选 content，数字会偏小。</li>
          <li>耗时取单条 <span className="mono">time</span>，累计耗时是简单相加，不等于页面总加载时间（请求是并行的）。</li>
          <li>失败请求 = 状态码 ≥ 400 或带 <span className="mono">_error</span>；被浏览器缓存命中（304）不算失败。</li>
          <li>导出的 cURL 会带上请求头与请求体，但会跳过 <span className="mono">host</span>、<span className="mono">content-length</span> 和 HTTP/2 伪头。</li>
          <li>不解析 WebSocket、Server-Sent Events 帧内容，也不分析瀑布图的时间线重叠关系。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
