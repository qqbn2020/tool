import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { parseNestedQuery, stringifyNestedQuery } from './nested'

const SAMPLE_QUERY = 'filter[status]=paid&filter[amount][min]=100&items[0][sku]=A1&items[0][qty]=2&items[1][sku]=B2&items[1][qty]=1&tags=hot&tags=new'

const SAMPLE_JSON = `{
  "filter": { "status": "paid", "amount": { "min": 100 } },
  "items": [
    { "sku": "A1", "qty": 2 },
    { "sku": "B2", "qty": 1 }
  ],
  "tags": ["hot", "new"]
}`

export default function UrlQueryNestedTool() {
  const [mode, setMode] = useState<'query-to-json' | 'json-to-query'>('query-to-json')
  const [queryInput, setQueryInput] = useState(SAMPLE_QUERY)
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON)
  const [bracket, setBracket] = useState(true)
  const [encodeValue, setEncodeValue] = useState(true)
  const toast = useToast()

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, data: parseNestedQuery(queryInput) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [queryInput])

  const built = useMemo(() => {
    try {
      return { ok: true as const, data: stringifyNestedQuery(jsonInput, { bracket, encodeValue, skipEmpty: false }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '生成失败' }
    }
  }, [jsonInput, bracket, encodeValue])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="嵌套查询串 ⇄ JSON" description="a[0][b]=1 / a.b.0=1 这类嵌套查询串与 JSON 互转，数组、重复参数都能还原">
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={(value) => setMode(value)}
          options={[
            { value: 'query-to-json', label: '查询串 → JSON' },
            { value: 'json-to-query', label: 'JSON → 查询串' },
          ]}
        />
      </Panel>

      {mode === 'query-to-json' ? (
        <>
          <Panel
            title="查询串"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => setQueryInput(SAMPLE_QUERY)}>填入示例</Button>
                <Button variant="ghost" onClick={() => setQueryInput('')}>清空</Button>
              </div>
            }
          >
            <TextBox value={queryInput} onChange={setQueryInput} rows={6} mono placeholder="a[0][b]=1&c.d=2" />
          </Panel>

          {parsed.ok ? (
            <>
              <Panel
                title="JSON"
                action={<Button variant="ghost" onClick={() => void copy(JSON.stringify(parsed.data.value, null, 2))}>复制 JSON</Button>}
              >
                <ResultBox value={JSON.stringify(parsed.data.value, null, 2)} rows={14} />
              </Panel>
              <Panel title="拆开的参数">
                <div style={{ overflowX: 'auto', maxHeight: 280, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr className="faint">
                        <th style={{ textAlign: 'left', padding: '6px 8px' }}>原始参数名</th>
                        <th style={{ textAlign: 'left', padding: '6px 8px' }}>值</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.data.pairs.map((pair, index) => (
                        <tr key={pair.name + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                          <td className="mono" style={{ padding: '6px 8px' }}>{pair.name}</td>
                          <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{pair.value || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsed.data.warnings.length > 0 && (
                  <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                    {parsed.data.warnings.slice(0, 10).map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </Panel>
            </>
          ) : (
            <Panel title="解析失败">
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>{parsed.error}</div>
            </Panel>
          )}
        </>
      ) : (
        <>
          <Panel
            title="JSON"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => setJsonInput(SAMPLE_JSON)}>填入示例</Button>
                <Button variant="ghost" onClick={() => setJsonInput('')}>清空</Button>
              </div>
            }
          >
            <TextBox value={jsonInput} onChange={setJsonInput} rows={12} mono placeholder='{"a":{"b":1}}' />
            <div className="row" style={{ marginTop: 12, flexWrap: 'wrap', gap: 8 }}>
              <label className="row" style={{ gap: 6, fontSize: 13 }}>
                <input type="checkbox" checked={bracket} onChange={(event) => setBracket(event.target.checked)} />
                数组用 <span className="mono">a[0]</span> 形式（否则 a.0）
              </label>
              <label className="row" style={{ gap: 6, fontSize: 13 }}>
                <input type="checkbox" checked={encodeValue} onChange={(event) => setEncodeValue(event.target.checked)} />
                URL 编码
              </label>
            </div>
          </Panel>

          {built.ok ? (
            <>
              <Panel
                title="查询串"
                action={<Button variant="ghost" onClick={() => void copy(built.data.query)}>复制</Button>}
              >
                <ResultBox value={built.data.query} rows={6} />
                <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                  <span className="chip chip-ok">{built.data.pairs.length} 个参数</span>
                </div>
                {built.data.warnings.length > 0 && (
                  <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                    {built.data.warnings.slice(0, 10).map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="参数明细">
                <div style={{ overflowX: 'auto', maxHeight: 280, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr className="faint">
                        <th style={{ textAlign: 'left', padding: '6px 8px' }}>参数名</th>
                        <th style={{ textAlign: 'left', padding: '6px 8px' }}>值</th>
                      </tr>
                    </thead>
                    <tbody>
                      {built.data.pairs.map((pair, index) => (
                        <tr key={pair.name + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                          <td className="mono" style={{ padding: '6px 8px' }}>{pair.name}</td>
                          <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{pair.value || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          ) : (
            <Panel title="生成失败">
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>{built.error}</div>
            </Panel>
          )}
        </>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>同一个参数名下混用中括号和点号（<span className="mono">a[0].b=1</span>）也会被正确拆成路径。</li>
          <li><span className="mono">a[]=1&amp;a[]=2</span> 会追加到数组；重复的标量参数（<span className="mono">a=1&amp;a=2</span>）会合并成 <span className="mono">["1","2"]</span>。</li>
          <li>值一律按字符串处理：<span className="mono">qty=2</span> 解析成 <span className="mono">"2"</span>，不做数字/布尔类型推断。</li>
          <li>反向生成时，<span className="mono">null</span> 输出为空值，空对象和空数组直接跳过并在提示里点名。</li>
          <li>上限：2000 个参数、20 层嵌套、数组下标不超过 10000，超出部分会跳过并提示。</li>
          <li>不做 PHP 的 <span className="mono">a[b][c]</span> 与 Ruby 的 <span className="mono">a[b][]</span> 之外的服务端特殊语义（例如 .NET 的 <span className="mono">a.b</span> 有时直接当键名）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
