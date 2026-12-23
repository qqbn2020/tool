import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { convertSql, styleLabel, type PlaceholderStyle } from './sqlplace'

const SAMPLE = `-- 注意字符串里的 ? 和注释里的 :fake 都不算占位符
UPDATE orders
   SET status = 'paid',
       note = '客户备注：什么时候发货? ',
       amount = :amount,
       updated_at = NOW()
 WHERE id = :id
   AND user_id = :uid
   AND status <> :status
   AND tag = 'a::b'`

export default function SqlPlaceholderTool() {
  const [input, setInput] = useState(SAMPLE)
  const [target, setTarget] = useState<PlaceholderStyle>('?')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: convertSql(input, target) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '转换失败' }
    }
  }, [input, target])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.sql)
    toast(ok ? '已复制 SQL' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="SQL 占位符风格互转" description="? / :name / $1 / @p1 之间互相转换，字符串和注释里的假问号原样保留">
      <Panel
        title="SQL"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={12} mono placeholder="SELECT * FROM t WHERE id = ? AND name = :name" />
      </Panel>

      <Panel title="目标风格">
        <Segmented
          value={target}
          onChange={(value) => setTarget(value)}
          options={[
            { value: '?', label: '?' },
            { value: ':name', label: ':name' },
            { value: '$n', label: '$1' },
            { value: '@pn', label: '@p1' },
          ]}
        />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>{styleLabel(target)}</div>
      </Panel>

      {result.ok ? (
        <>
          <Panel
            title="转换结果"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => void copy()}>复制 SQL</Button>
              </div>
            }
          >
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">源风格 {result.data.sourceStyle}</span>
              <span className="chip chip-ok">{result.data.params.length} 个参数</span>
            </div>
            <ResultBox value={result.data.sql} rows={16} />
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="参数顺序">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>序号</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>占位符</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>参数名</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.params.map((param) => (
                    <tr key={param.index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px' }}>{param.index}</td>
                      <td className="mono" style={{ padding: '6px 8px' }}>{param.placeholder}</td>
                      <td className="mono" style={{ padding: '6px 8px' }}>{param.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="转换失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>扫描时会跳过单引号字符串（含 <span className="mono">''</span> 转义）、<span className="mono">"…"</span> / <span className="mono">`…`</span> 标识符、<span className="mono">-- </span> 与 <span className="mono">/* */</span> 注释、<span className="mono">$tag$…$tag$</span> 美元引号字符串。</li>
          <li>PostgreSQL 的 <span className="mono">?</span> / <span className="mono">?|</span> / <span className="mono">?&amp;</span> jsonb 运算符和 <span className="mono">::</span> 类型转换不会被当成占位符。</li>
          <li>转成 <span className="mono">:name</span> / <span className="mono">$1</span> / <span className="mono">@p1</span> 时，同名参数复用同一个序号；转成 <span className="mono">?</span> 时同名参数会拆成多个位置，绑定值需重复传。</li>
          <li>不改写 SQL 逻辑，也不校验语法；参数值需要你自己按表格顺序绑定。</li>
          <li>MySQL 的 <span className="mono">?</span> 与 SQL Server 的 <span className="mono">@p1</span> 之间的参数命名只是形式转换，驱动层的类型、<span className="mono">OUTPUT</span> 参数等不做处理。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
