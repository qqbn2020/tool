import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { formatFileSize } from '../../shared/lib/file-size'
import { parseRawHttp, toCurl, toFetch, type RawHttp } from './httpraw'

const SAMPLE = `POST /api/v2/orders?from=web&lang=zh-CN HTTP/1.1
Host: api.example.com
Connection: keep-alive
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig
Cookie: sid=abc123; theme=dark
Accept: application/json

{"skuId":10086,"count":2,"remark":"尽快发货"}`

const rowsOf = (pairs: { name: string; value: string }[]) => pairs

const Table = ({ pairs, nameLabel }: { pairs: { name: string; value: string }[]; nameLabel: string }) => {
  if (!pairs.length) return <div className="faint" style={{ fontSize: 13 }}>没有</div>
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr className="faint">
            <th style={{ textAlign: 'left', padding: '6px 8px' }}>{nameLabel}</th>
            <th style={{ textAlign: 'left', padding: '6px 8px' }}>值</th>
          </tr>
        </thead>
        <tbody>
          {rowsOf(pairs).map((pair, index) => (
            <tr key={pair.name + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
              <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{pair.name}</td>
              <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{pair.value || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HttpRawParseTool() {
  const [input, setInput] = useState(SAMPLE)
  const [lang, setLang] = useState<'curl' | 'fetch'>('curl')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, raw: parseRawHttp(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const code = useMemo(() => {
    if (!result.ok) return ''
    const raw: RawHttp = result.raw
    if (raw.kind !== 'request') return ''
    try {
      return lang === 'curl' ? toCurl(raw) : toFetch(raw)
    } catch {
      return ''
    }
  }, [result, lang])

  const copy = async () => {
    if (!code) return
    const ok = await copyText(code)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="原始 HTTP 报文解析" description="粘贴 DevTools / 抓包工具里的原始报文，拆出 URL、参数、请求头、Cookie 与正文，并转成 curl 或 fetch">
      <Panel
        title="原始报文"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={14} mono placeholder={'POST /api/order HTTP/1.1\nHost: example.com\n\n{...}'} />
      </Panel>

      {result.ok ? (
        <>
          <Panel title="基本信息">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip">{result.raw.kind === 'request' ? '请求' : '响应'}</span>
              {result.raw.kind === 'request' && <span className="chip chip-ok">{result.raw.method}</span>}
              {result.raw.kind === 'response' && <span className="chip chip-ok">{result.raw.status} {result.raw.statusText}</span>}
              <span className="chip">{result.raw.protocol}</span>
              <span className="chip">正文：{result.raw.bodyKind}</span>
              {result.raw.body && <span className="chip">正文大小 {formatFileSize(new TextEncoder().encode(result.raw.body).length)}</span>}
            </div>
            {result.raw.url && (
              <div style={{ marginTop: 10 }}>
                <div className="faint" style={{ fontSize: 12, marginBottom: 4 }}>完整 URL</div>
                <div className="mono" style={{ fontSize: 13, wordBreak: 'break-all' }}>{result.raw.url}</div>
              </div>
            )}
            {result.raw.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.raw.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="查询参数">
            <Table pairs={result.raw.query} nameLabel="参数名" />
          </Panel>

          <Panel title="请求头">
            <Table pairs={result.raw.headers} nameLabel="头名称" />
          </Panel>

          {result.raw.cookies.length > 0 && (
            <Panel title="Cookie">
              <Table pairs={result.raw.cookies} nameLabel="名称" />
            </Panel>
          )}

          {result.raw.bodyKind === '表单' && (
            <Panel title="表单字段">
              <Table pairs={result.raw.formFields} nameLabel="字段" />
            </Panel>
          )}

          {result.raw.bodyKind === 'JSON' ? (
            <Panel title="正文（JSON）">
              <ResultBox value={JSON.stringify(result.raw.bodyJson, null, 2)} rows={12} />
            </Panel>
          ) : result.raw.body ? (
            <Panel title="正文">
              <ResultBox value={result.raw.body.slice(0, 20000)} rows={10} />
            </Panel>
          ) : null}

          {result.raw.kind === 'request' && code ? (
            <Panel
              title="生成的代码"
              action={
                <div className="row">
                  <Segmented
                    value={lang}
                    onChange={(value) => setLang(value)}
                    options={[
                      { value: 'curl', label: 'curl' },
                      { value: 'fetch', label: 'fetch' },
                    ]}
                  />
                  <Button variant="ghost" onClick={() => void copy()}>复制</Button>
                </div>
              }
            >
              <ResultBox value={code} rows={14} />
            </Panel>
          ) : null}
        </>
      ) : (
        <Panel title="解析失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>识别三种起始行：`方法 路径 HTTP/x`、`HTTP/x 状态码 说明`、以及 HTTP/2 伪头（`:method` / `:path` / `:authority`）。</li>
          <li>头部支持折行续接（下一行以空格或制表符开头），Cookie 会按 `;` 拆成表格。</li>
          <li>正文按 <span className="mono">Content-Type</span> 判断：JSON 会格式化，<span className="mono">x-www-form-urlencoded</span> 会拆字段，multipart 只按文本展示不拆。</li>
          <li>带 <span className="mono">Content-Encoding: gzip/br</span> 的报文正文是压缩字节，这里不做解压，需要先在 DevTools 里看已解压的内容。</li>
          <li>生成的 curl 会自动丢掉 <span className="mono">Content-Length / Host / Connection / Accept-Encoding</span>（让 curl 自己算），其余头原样保留。</li>
          <li>只做解析与代码生成，不发起任何真实请求；报文上限 1MB。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
