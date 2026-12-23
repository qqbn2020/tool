import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { digestSlowLog, digestToCsv } from './slowlog'

const SAMPLE = `# Time: 2026-01-05T10:12:33.123456+08:00
# User@Host: app[app] @ 10.0.0.5 []  Id: 88123
# Query_time: 6.732145  Lock_time: 0.000210 Rows_sent: 20  Rows_examined: 812340
SET timestamp=1767579153;
SELECT * FROM orders WHERE user_id = 12345 AND status = 'paid' ORDER BY created_at DESC LIMIT 20;
# Time: 2026-01-05T10:13:01.000001+08:00
# User@Host: app[app] @ 10.0.0.5 []  Id: 88124
# Query_time: 4.120000  Lock_time: 0.000100 Rows_sent: 1  Rows_examined: 500120
SET timestamp=1767579181;
SELECT count(*) FROM order_item WHERE order_id IN (1,2,3,4,5,6,7,8);
# Time: 2026-01-05T10:15:44.500000+08:00
# User@Host: report[report] @ 10.0.0.9 []  Id: 90001
# Query_time: 12.880000  Lock_time: 0.002000 Rows_sent: 120000  Rows_examined: 9000000
SET timestamp=1767579344;
SELECT * FROM orders WHERE created_at >= '2026-01-01';`

export default function SlowlogDigestTool() {
  const [input, setInput] = useState(SAMPLE)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: digestSlowLog(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const copyFingerprint = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制指纹' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="慢查询日志聚合" description="把 MySQL 慢日志按 SQL 指纹归并，按总耗时排序，直接看出该优化哪几条">
      <Panel
        title="慢日志文本"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => fileRef.current?.click()}>导入文件</Button>
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <input
          ref={fileRef}
          type="file"
          accept=".log,.txt,text/plain"
          style={{ display: 'none' }}
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            if (file.size > 5 * 1024 * 1024) {
              toast('文件超过 5MB，请先切割', 'error')
              return
            }
            setInput(await file.text())
          }}
        />
        <TextBox value={input} onChange={setInput} rows={12} mono placeholder="# Time: … / # Query_time: … / SELECT …" />
      </Panel>

      {result.ok ? (
        <>
          <Panel title="总览">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip">条目 {result.data.parsedEntries}</span>
              <span className="chip">不同指纹 {result.data.rows.length}</span>
              <span className="chip">总耗时 {result.data.totalTime}s</span>
              <span className="chip">最慢一次 {result.data.maxTime}s</span>
              {result.data.skippedLines > 0 && <span className="chip chip-warn">缺耗时 {result.data.skippedLines}</span>}
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="按总耗时排序"
            action={
              <Button variant="ghost" onClick={() => downloadBlob(new Blob([digestToCsv(result.data.rows)], { type: 'text/csv;charset=utf-8' }), 'slowlog-digest.csv')}>
                导出 CSV
              </Button>
            }
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>次数</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>总耗时</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>平均</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>最慢</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>P95</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>占比</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>平均扫描</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>SQL 指纹</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.rows.map((row) => (
                    <tr key={row.fingerprint} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px' }}>{row.count}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.totalTime}s</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.avgTime}s</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.maxTime}s</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.p95}s</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.timeRatio}%</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.avgRowsExamined}</td>
                      <td style={{ padding: '6px 8px', minWidth: 280 }}>
                        <div className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                          {row.fingerprint.length > 160 ? row.fingerprint.slice(0, 160) + '…' : row.fingerprint}
                        </div>
                        <div className="row" style={{ gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                          {row.flags.map((flag) => (
                            <span key={flag} className="chip chip-warn" style={{ fontSize: 11 }}>{flag}</span>
                          ))}
                          <Button variant="ghost" onClick={() => void copyFingerprint(row.fingerprint)}>复制</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="最慢的一次原文">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 2 }}>
              {result.data.rows.slice(0, 5).map((row) => (
                <li key={row.fingerprint} className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {row.maxTime}s · {row.sample.length > 220 ? row.sample.slice(0, 220) + '…' : row.sample}
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <Panel title="解析失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>指纹规则：字符串字面量 → <span className="mono">?</span>、数字 → <span className="mono">?</span>、<span className="mono">IN (…)</span> 列表压成一个、空白折叠、转小写。</li>
          <li>只认 MySQL 慢日志格式（<span className="mono"># Time:</span> / <span className="mono"># Query_time:</span> / SQL 以 <span className="mono">;</span> 结尾）；其它格式会落到「缺耗时」提示里。</li>
          <li>P95 用最近秩法（nearest-rank）在同类指纹内计算，样本少于 20 条时参考意义有限。</li>
          <li>标记是启发式：耗时占比 ≥20% 记「耗时大户」、次数 ≥10 记「高频」、扫描/返回 ≥1000 记「疑似全表扫描」。</li>
          <li>不做 <span className="mono">EXPLAIN</span>、不给索引建议（那类判断需要真实表结构与数据分布）。</li>
          <li>上限：单次 5MB、5000 条；不联网、不上传，全部在浏览器里算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
