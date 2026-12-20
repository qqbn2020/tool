import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `1001
1002
1003
abc-9
张三`

export default function SqlValuesTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [mode, setMode] = useState<'in' | 'insert' | 'placeholder'>('in')
  const [table, setTable] = useState('users')
  const [column, setColumn] = useState('id')
  const [quoteNumbers, setQuoteNumbers] = useState<'auto' | 'all'>('auto')
  const toast = useToast()

  const out = useMemo(() => {
    const values = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== '')
    if (values.length === 0) return { error: '没有可用值', value: '', numbers: 0, strings: 0 }
    const isNumeric = (text: string) => /^-?\d+(\.\d+)?$/.test(text)
    const quote = (text: string): string => {
      if (quoteNumbers === 'auto' && isNumeric(text)) return text
      return `'${text.replace(/'/g, "''")}'`
    }
    const numbers = values.filter(isNumeric).length
    let value = ''
    if (mode === 'in') {
      value = `WHERE ${column || 'id'} IN (\n  ${values.map(quote).join(',\n  ')}\n)`
    } else if (mode === 'insert') {
      const target = table || 'table_name'
      const col = column || 'col'
      value = `INSERT INTO ${target} (${col}) VALUES\n  ${values.map((item) => `(${quote(item)})`).join(',\n  ')};`
    } else {
      value = `WHERE ${column || 'id'} IN (${values.map(() => '?').join(', ')})\n\n-- 参数（按顺序）：\n${values.map((item, index) => `-- ${index + 1}. ${item}`).join('\n')}`
    }
    return { error: '', value, numbers, strings: values.length - numbers }
  }, [raw, mode, table, column, quoteNumbers])

  return (
    <ToolLayout title="值列表转 SQL" description="从 Excel 粘一列 ID 出来，转成能直接跑的 IN / INSERT / 占位符">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'in' | 'insert' | 'placeholder')}
            options={[
              { value: 'in', label: 'IN 列表' },
              { value: 'insert', label: 'INSERT' },
              { value: 'placeholder', label: '占位符' },
            ]}
          />
        }
      >
        <Field label="每行一个值" hint="首尾空格会去掉，空行忽略">
          <TextBox value={raw} onChange={setRaw} rows={8} placeholder="1001" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {mode !== 'in' && (
            <Field label="表名" inline>
              <Input value={table} onChange={setTable} placeholder="users" ariaLabel="表名" />
            </Field>
          )}
          <Field label="字段名" inline>
            <Input value={column} onChange={setColumn} placeholder="id" ariaLabel="字段名" />
          </Field>
          <Segmented
            value={quoteNumbers}
            onChange={(value) => setQuoteNumbers(value as 'auto' | 'all')}
            options={[
              { value: 'auto', label: '数字不加引号' },
              { value: 'all', label: '全部加引号' },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={12} />
            <p className="faint" style={{ marginTop: 10 }}>
              识别为数字 {out.numbers} 个，文本 {out.strings} 个；单引号已按 SQL 规则翻倍。
              上千条时 IN 会有长度与性能问题，改临时表或分批更稳。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
