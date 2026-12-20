import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import styles from './compound.module.css'

type Frequency = '1' | '4' | '12' | '365' | 'continuous'

interface YearRow {
  year: number
  invested: number
  balance: number
  gain: number
}

const money = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })

const fmt = (value: number): string => `¥${money.format(Math.round(value))}`

function effectiveAnnualRate(rate: number, frequency: Frequency): number {
  if (frequency === 'continuous') return Math.exp(rate) - 1
  const periods = Number(frequency)
  return Math.pow(1 + rate / periods, periods) - 1
}

export default function CompoundTool() {
  const [principal, setPrincipal] = useState('100000')
  const [rate, setRate] = useState('6')
  const [years, setYears] = useState('10')
  const [frequency, setFrequency] = useState<Frequency>('12')
  const [monthly, setMonthly] = useState('1000')

  const result = useMemo(() => {
    const initial = Number(principal)
    const annualRate = Number(rate) / 100
    const totalYears = Math.min(Math.max(Math.round(Number(years) || 0), 1), 60)
    const monthlyAdd = Number(monthly) || 0
    if (!Number.isFinite(initial) || initial < 0) return null
    if (!Number.isFinite(annualRate) || annualRate <= -1) return null

    const ear = effectiveAnnualRate(annualRate, frequency)
    const monthlyRate = Math.pow(1 + ear, 1 / 12) - 1

    let balance = initial
    let invested = initial
    const rows: YearRow[] = []

    for (let year = 1; year <= totalYears; year++) {
      for (let month = 1; month <= 12; month++) {
        balance *= 1 + monthlyRate
        if (monthlyAdd > 0) {
          balance += monthlyAdd
          invested += monthlyAdd
        }
      }
      rows.push({ year, invested, balance, gain: balance - invested })
    }

    const doublingYears = ear > 0 ? Math.log(2) / Math.log(1 + ear) : Infinity

    return {
      rows,
      final: balance,
      invested,
      gain: balance - invested,
      ear,
      doublingYears,
      totalYears,
    }
  }, [principal, rate, years, frequency, monthly])

  return (
    <ToolLayout
      title="复利 / 收益计算"
      description="算一算长期持有或定投到底能滚出多少：支持不同复利频率、每月追加投入，并给出有效年化"
    >
      <Panel title="投资参数">
        <div className={styles.form}>
          <Field label="初始本金（元）">
            <Input type="number" value={principal} onChange={setPrincipal} min={0} ariaLabel="初始本金" />
          </Field>
          <Field label="年化收益率（%）">
            <Input type="number" value={rate} onChange={setRate} step={0.1} ariaLabel="年化收益率" />
          </Field>
          <Field label="投资年限">
            <Input type="number" value={years} onChange={setYears} min={1} max={60} ariaLabel="投资年限" />
          </Field>
          <Field label="复利频率">
            <Select
              value={frequency}
              onChange={(value) => setFrequency(value as Frequency)}
              ariaLabel="复利频率"
              options={[
                { value: '1', label: '每年' },
                { value: '4', label: '每季度' },
                { value: '12', label: '每月' },
                { value: '365', label: '每日' },
                { value: 'continuous', label: '连续复利' },
              ]}
            />
          </Field>
          <Field label="每月追加（元）">
            <Input type="number" value={monthly} onChange={setMonthly} min={0} ariaLabel="每月追加" />
          </Field>
        </div>
        <p className={styles.note}>结果为理论测算，未考虑税费、手续费与收益波动，实际收益以产品为准。</p>
      </Panel>

      {result ? (
        <>
          <div className={styles.cards}>
            <div className={styles.card}>
              <span className={styles.cardLabel}>期末总资产</span>
              <span className={styles.cardValue}>{fmt(result.final)}</span>
              <span className={styles.cardSub}>{result.totalYears} 年后</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>总投入</span>
              <span className={styles.cardValue}>{fmt(result.invested)}</span>
              <span className={styles.cardSub}>本金 {fmt(Number(principal))} + 追加</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>累计收益</span>
              <span className={styles.cardValue}>{fmt(result.gain)}</span>
              <span className={styles.cardSub}>
                {result.invested > 0 ? `收益率 ${((result.gain / result.invested) * 100).toFixed(1)}%` : '—'}
              </span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>有效年化</span>
              <span className={styles.cardValue}>{(result.ear * 100).toFixed(2)}%</span>
              <span className={styles.cardSub}>
                {Number.isFinite(result.doublingYears) ? `约 ${result.doublingYears.toFixed(1)} 年翻倍` : '不适用'}
              </span>
            </div>
          </div>

          <Panel title="逐年资产变化">
            <div className={styles.tableWrap}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 70 }}>第几年</th>
                    <th>累计投入</th>
                    <th>期末余额</th>
                    <th>累计收益</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.year}>
                      <td className="faint">{row.year}</td>
                      <td className="mono">{money.format(Math.round(row.invested))}</td>
                      <td className="mono">{money.format(Math.round(row.balance))}</td>
                      <td className="mono">{money.format(Math.round(row.gain))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <div className={styles.error}>请填写有效的本金、年化收益率与年限</div>
      )}
    </ToolLayout>
  )
}
