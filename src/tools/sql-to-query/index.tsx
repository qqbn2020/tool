import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { sqlToQuery } from './sql'

const SAMPLE = `SELECT DISTINCT u.id, u.name AS user_name, COUNT(o.id) AS order_count
FROM users AS u
LEFT JOIN orders AS o ON o.user_id = u.id AND o.status = 'paid'
WHERE u.status = 'active'
  AND (u.level >= 3 OR u.vip = 1)
  AND u.email IS NOT NULL
  AND u.id NOT IN (1, 2, 3)
  AND u.created_at BETWEEN '2025-01-01' AND '2025-12-31'
GROUP BY u.id, u.name
HAVING COUNT(o.id) > 2
ORDER BY order_count DESC, u.id ASC
LIMIT 20 OFFSET 40;`

export default function SqlToQueryTool() {
  const [input, setInput] = useState(SAMPLE)
  const [target, setTarget] = useState('laravel')
  const [code, setCode] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [error, setError] = useState('')
  const toast = useToast()

  const convert = () => {
    setError('')
    try {
      const result = sqlToQuery(input, target as 'laravel' | 'eloquent' | 'knex')
      setCode(result.code)
      setWarnings(result.warnings)
      toast('已转换', 'success')
    } catch (err) {
      setCode('')
      setWarnings([])
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <ToolLayout title="SQL 转 Laravel / Knex" description="把常见 SELECT 直接翻成 Query Builder、Eloquent 或 Knex 链式调用，复杂条件退化为 whereRaw 而不是瞎猜">
      <Panel title="SQL 与目标">
        <TextBox value={input} onChange={setInput} rows={14} placeholder="粘贴一条 SELECT 语句" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="输出目标">
            <Select
              value={target}
              onChange={setTarget}
              options={[
                { value: 'laravel', label: 'Laravel Query Builder（DB::table）' },
                { value: 'eloquent', label: 'Eloquent 模型（Xxx::query）' },
                { value: 'knex', label: 'Knex' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={convert}>转换</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
          <Button variant="ghost" onClick={() => setInput('SELECT id, name FROM users WHERE status = ? AND created_at > ? ORDER BY id DESC LIMIT 50')}>
            填入带占位符示例
          </Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 10, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </Panel>

      <Panel
        title="转换结果"
        action={
          <Button
            variant="ghost"
            disabled={!code}
            onClick={async () => {
              const ok = await copyText(code)
              toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={code} rows={20} placeholder="点「转换」后显示" />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>覆盖 SELECT / DISTINCT / 别名 / INNER、LEFT、RIGHT、CROSS JOIN / WHERE（含括号与 AND、OR 嵌套）/ GROUP BY / HAVING / ORDER BY / LIMIT OFFSET。</li>
          <li>WHERE 里的 <span className="mono">IN</span>、<span className="mono">BETWEEN</span>、<span className="mono">IS NULL</span>、<span className="mono">LIKE</span> 会转成对应的 <span className="mono">whereIn / whereBetween / whereNull / where</span>；两个列相比会用 <span className="mono">whereColumn</span>。</li>
          <li>表达式、函数、窗口函数、无法安全拆分的条件会退化成 <span className="mono">whereRaw / DB::raw</span>，并在上方给出提示——宁可原样保留，也不猜错语义。</li>
          <li>SQL 里的 <span className="mono">?</span> 占位符会原样留在结果里，绑定参数请自行传入；字符串与数字字面量会转成 PHP / JS 字面量。</li>
          <li>CTE（WITH）、UNION、子查询不接受，会直接报错；Eloquent 目标按表名粗略推测模型名（复数去 s），生成后请核对命名。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
