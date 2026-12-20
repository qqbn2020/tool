import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const group = (value: number, digits: number): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const toChinese = (value: number): string => {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2).replace(/\.?0+$/, '')} 亿`
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(2).replace(/\.?0+$/, '')} 万`
  return `${sign}${abs.toLocaleString('en-US')}`
}

interface FormatRow {
  name: string
  value: string
  note: string
}

interface FormatOut {
  error: string
  base: number
  rows: FormatRow[]
  percentRows: FormatRow[]
}

const EMPTY_OUT: FormatOut = { error: '', base: 0, rows: [], percentRows: [] }

export default function NumFormatTool() {
  const [raw, setRaw] = useState('1234567.891')
  const [digits, setDigits] = useState('2')
  const [percent, setPercent] = useState('12.5')
  const toast = useToast()

  const out = useMemo<FormatOut>(() => {
    const cleaned = raw.replace(/[,\s_]/g, '')
    if (cleaned === '') return { ...EMPTY_OUT, error: '请输入数字' }
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(cleaned)) return { ...EMPTY_OUT, error: `「${raw}」不是合法数字（可含千分位逗号）` }
    const value = Number(cleaned)
    if (!Number.isFinite(value)) return { ...EMPTY_OUT, error: '数值超出可表示范围' }
    const places = Math.max(0, Math.min(20, Number(digits) || 0))
    const rows: FormatRow[] = [
      { name: '千分位', value: group(value, places), note: `保留 ${places} 位小数，四舍五入` },
      { name: '无千分位', value: value.toFixed(places), note: '脚本、接口里常见写法' },
      { name: '中文单位', value: toChinese(value), note: '超过 1 万自动用万/亿' },
      { name: '科学计数法', value: value.toExponential(places), note: 'toExponential 输出' },
      { name: '紧凑写法', value: new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 2 }).format(value), note: 'Intl compact（如 123万）' },
      { name: '万亿位拆解', value: `${Math.trunc(value).toLocaleString('en-US')}（整数部分）`, note: '小数部分另外看千分位' },
      { name: '十六进制', value: Number.isInteger(value) ? `0x${Math.abs(value).toString(16)}${value < 0 ? '（负数取绝对值）' : ''}` : '仅整数可转', note: '整数专用' },
      { name: '二进制', value: Number.isInteger(value) ? `0b${Math.abs(value).toString(2)}` : '仅整数可转', note: '整数专用' },
    ]
    const pct = Number(percent)
    const percentRows: FormatRow[] = Number.isFinite(pct)
      ? [
          { name: '百分比 → 小数', value: String(pct / 100), note: `${pct}% 作为系数` },
          { name: '小数 → 百分比', value: `${group(value * 100, places)}%`, note: '当前数值乘 100' },
        ]
      : []
    return { error: '', base: value, rows, percentRows }
  }, [raw, digits, percent])

  return (
    <ToolLayout title="数字格式化" description="报表里那个数到底该写成 1,234,567.89 还是 123.46 万？一次全列出来">
      <Panel title="输入">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数字" inline hint="可带千分位逗号">
            <Input value={raw} onChange={setRaw} placeholder="1234567.891" ariaLabel="数字" />
          </Field>
          <Field label="小数位" inline hint="0–20">
            <Input value={digits} onChange={setDigits} type="number" min={0} max={20} ariaLabel="小数位" />
          </Field>
          <Field label="百分比换算" inline hint="填百分数本身，如 12.5">
            <Input value={percent} onChange={setPercent} type="number" ariaLabel="百分比" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel
            title="各种写法"
            action={<Button variant="ghost" onClick={() => copyText(out.rows.map((row) => `${row.name}\t${row.value}`).join('\n')).then((ok) => toast(ok ? '已复制全部' : '复制失败', ok ? 'success' : 'error'))}>复制全部</Button>}
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 130 }}>格式</th>
                  <th>结果</th>
                  <th style={{ width: 220 }}>说明</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td className="mono">{row.value}</td>
                    <td className="faint" style={{ fontSize: 12.5 }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          {out.percentRows.length > 0 && (
            <Panel title="百分比">
              <table className="data-table">
                <tbody>
                  {out.percentRows.map((row) => (
                    <tr key={row.name}>
                      <td style={{ width: 160 }}>{row.name}</td>
                      <td className="mono">{row.value}</td>
                      <td className="faint" style={{ width: 240, fontSize: 12.5 }}>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          )}
        </>
      )}

      <Panel title="注意">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          金额一律用整数「分」或字符串运算，别用浮点；<code className="mono">0.1 + 0.2</code> 在 JS 里不等于 0.3。
          四舍五入也分「银行家舍入」与「四舍五入」，财务对账前先跟业务确认口径。
        </p>
      </Panel>
    </ToolLayout>
  )
}
