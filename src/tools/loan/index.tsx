import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'
import styles from './loan.module.css'

type Method = 'equal-payment' | 'equal-principal'

interface PlanRow {
  period: number
  payment: number
  principal: number
  interest: number
  balance: number
}

const currency = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const money = (value: number) => `¥${currency.format(Number.isFinite(value) ? value : 0)}`

function buildPlan(
  amount: number,
  months: number,
  annualRate: number,
  method: Method,
): { rows: PlanRow[]; totalPayment: number; totalInterest: number; firstPayment: number; lastPayment: number } {
  const rate = annualRate / 100 / 12
  const rows: PlanRow[] = []
  let balance = amount
  let totalPayment = 0
  let totalInterest = 0

  if (method === 'equal-payment') {
    const payment =
      rate === 0 ? amount / months : (amount * rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1)
    for (let period = 1; period <= months; period++) {
      const interest = balance * rate
      const principal = Math.min(payment - interest, balance)
      balance -= principal
      totalPayment += principal + interest
      totalInterest += interest
      rows.push({ period, payment: principal + interest, principal, interest, balance })
    }
    return {
      rows,
      totalPayment,
      totalInterest,
      firstPayment: rows[0]?.payment ?? 0,
      lastPayment: rows[rows.length - 1]?.payment ?? 0,
    }
  }

  const principalPart = amount / months
  for (let period = 1; period <= months; period++) {
    const interest = balance * rate
    const principal = Math.min(principalPart, balance)
    balance -= principal
    totalPayment += principal + interest
    totalInterest += interest
    rows.push({ period, payment: principal + interest, principal, interest, balance })
  }
  return {
    rows,
    totalPayment,
    totalInterest,
    firstPayment: rows[0]?.payment ?? 0,
    lastPayment: rows[rows.length - 1]?.payment ?? 0,
  }
}

export default function LoanTool() {
  const [amount, setAmount] = useState('100')
  const [rate, setRate] = useState('3.1')
  const [years, setYears] = useState('30')
  const [method, setMethod] = useState<Method>('equal-payment')

  const result = useMemo(() => {
    const amountValue = Number(amount) * 10000
    const rateValue = Number(rate)
    const months = Math.round(Number(years) * 12)
    if (!Number.isFinite(amountValue) || amountValue <= 0) return null
    if (!Number.isFinite(rateValue) || rateValue < 0) return null
    if (!Number.isFinite(months) || months <= 0 || months > 600) return null
    return buildPlan(amountValue, months, rateValue, method)
  }, [amount, rate, years, method])

  return (
    <ToolLayout title="房贷 / 贷款计算" description="输入金额、年利率与期限，查看月供、总利息与逐月还款计划">
      <Panel title="贷款参数">
        <div className={styles.form}>
          <Field label="贷款金额（万元）">
            <Input type="number" value={amount} onChange={setAmount} min={0} step={1} ariaLabel="贷款金额" />
          </Field>
          <Field label="年利率（%）">
            <Input type="number" value={rate} onChange={setRate} min={0} step={0.05} ariaLabel="年利率" />
          </Field>
          <Field label="贷款年限（年）">
            <Input type="number" value={years} onChange={setYears} min={1} step={1} ariaLabel="贷款年限" />
          </Field>
          <Field label="还款方式">
            <Segmented
              value={method}
              onChange={setMethod}
              options={[
                { value: 'equal-payment', label: '等额本息' },
                { value: 'equal-principal', label: '等额本金' },
              ]}
            />
          </Field>
        </div>
        <p className={styles.note}>
          结果为理论测算，未考虑提前还款、利率调整与银行手续费，仅供参考。
        </p>
      </Panel>

      {result && (
        <>
          <div className={styles.cards}>
            <div className={styles.card}>
              <span className={styles.cardLabel}>每月还款</span>
              <span className={styles.cardValue}>
                {method === 'equal-payment'
                  ? money(result.firstPayment)
                  : `${money(result.firstPayment)} 起`}
              </span>
              <span className={styles.cardSub}>
                {method === 'equal-payment'
                  ? `固定还款 ${result.rows.length} 期`
                  : `首月最高，末月 ${money(result.lastPayment)}`}
              </span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>支付利息</span>
              <span className={styles.cardValue}>{money(result.totalInterest)}</span>
              <span className={styles.cardSub}>
                约占本金 {((result.totalInterest / (Number(amount) * 10000)) * 100).toFixed(1)}%
              </span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>还款总额</span>
              <span className={styles.cardValue}>{money(result.totalPayment)}</span>
              <span className={styles.cardSub}>共 {result.rows.length} 期</span>
            </div>
          </div>

          <Panel title={`还款计划（${result.rows.length} 期）`}>
            <div className={styles.tableWrap}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>期数</th>
                    <th>月供</th>
                    <th>本金</th>
                    <th>利息</th>
                    <th>剩余本金</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.period}>
                      <td>{row.period}</td>
                      <td className="mono">{currency.format(row.payment)}</td>
                      <td className="mono">{currency.format(row.principal)}</td>
                      <td className="mono">{currency.format(row.interest)}</td>
                      <td className="mono faint">{currency.format(Math.max(0, row.balance))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {!result && <div className={styles.error}>请填写有效的金额、利率与年限（年限不超过 50 年）</div>}
    </ToolLayout>
  )
}
