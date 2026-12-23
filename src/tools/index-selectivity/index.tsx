import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { evaluateSelectivity, type ColumnInput } from './selectivity'

const COLORS: Record<string, string> = {
  很适合: '#15803d',
  可用: '#0ea5e9',
  收益低: '#b45309',
  基本没用: '#dc2626',
}

export default function IndexSelectivityTool() {
  const [rows, setRows] = useState('2000000')
  const [raw, setRaw] = useState(
    ['user_id,1800000,是,否', 'status,5,是,否', 'created_at,1750000,否,是', 'email,1900000,是,否'].join('\n'),
  )
  const [composite, setComposite] = useState('user_id,status')

  const columns = useMemo<ColumnInput[]>(() => {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name = '', distinct = '0', equality = '否', range = '否'] = line.split(/[,，]/).map((item) => item.trim())
        return {
          name,
          distinct: Number(distinct),
          equality: /是|yes|y|true|1/i.test(equality),
          range: /是|yes|y|true|1/i.test(range),
        }
      })
  }, [raw])

  const result = useMemo(() => {
    try {
      const names = composite
        .split(/[,，]/)
        .map((item) => item.trim())
        .filter(Boolean)
      return { ok: true as const, data: evaluateSelectivity(Number(rows), columns, names) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [rows, columns, composite])

  const fillDemo = () => {
    setRows('2000000')
    setRaw(['user_id,1800000,是,否', 'status,5,是,否', 'created_at,1750000,否,是', 'email,1900000,是,否'].join('\n'))
    setComposite('user_id,status')
  }

  return (
    <ToolLayout title="索引选择率与收益评估" description="按行数与去重值算出选择率，判断单列索引值不值得建、联合索引该怎么排字段">
      <Panel
        title="表与字段"
        action={<Button variant="ghost" onClick={fillDemo}>填回示例</Button>}
      >
        <Field label="表总行数">
          <Input value={rows} onChange={setRows} ariaLabel="表行数" />
        </Field>
        <div style={{ marginTop: 12 }}>
          <Field label="字段列表" hint="每行一个：字段名,去重值数,用于等值(是/否),用于范围(是/否)">
            <TextBox value={raw} onChange={setRaw} rows={8} mono placeholder="user_id,1800000,是,否" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="想评估的联合索引字段" hint="逗号分隔，留空则不评估">
            <Input value={composite} onChange={setComposite} placeholder="user_id,status" ariaLabel="联合索引字段" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="单列评估">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>字段</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>选择率</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>平均命中行</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>评分</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>结论</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>建议</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.columns.map((column) => (
                    <tr key={column.name} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{column.name}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(column.selectivity * 100).toFixed(2)}%</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{column.avgRowsPerValue}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{column.score}</td>
                      <td style={{ padding: '6px 8px', color: COLORS[column.verdict], whiteSpace: 'nowrap' }}>{column.verdict}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{column.advice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
              选择率 = 去重值数 ÷ 表行数；平均命中行 = 表行数 ÷ 去重值数。最值得单独建索引的字段是 <b>{result.data.bestSingle ?? '—'}</b>。
            </div>
          </Panel>

          {result.data.composite && (
            <Panel title="联合索引评估">
              <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <span className="chip chip-ok">{result.data.composite.columns.join(' → ')}</span>
                <span className="chip">联合选择率 {(result.data.composite.selectivity * 100).toFixed(2)}%</span>
                <span className="chip">预计命中 {result.data.composite.avgRowsPerValue} 行</span>
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.composite.advice}</div>
            </Panel>
          )}

          {result.data.warnings.length > 0 && (
            <Panel title="提醒">
              <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>选择率 = 去重值数 ÷ 表行数，越接近 1 区分度越高；平均命中行 = 行数 ÷ 去重值数，越小越适合索引。</li>
          <li>评分是经验加权（选择率 40 分 + 命中行 40 分 + 是否等值 15 分 + 是否范围 5 分），用于排序比较，不是数据库的真实成本模型。</li>
          <li>联合选择率按「独立假设」估算：<span className="mono">1 − Π(1 − s_i)</span>，字段间相关性强时会严重高估，例如「城市 + 邮编」。</li>
          <li>去重值数应取 <span className="mono">SHOW INDEX FROM t</span> 的 <span className="mono">Cardinality</span>，那是采样估算值，本身就有误差。</li>
          <li>不考虑回表成本、覆盖索引、索引体积、写入放大；真实决策还要看 <span className="mono">EXPLAIN</span> 与慢日志。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
