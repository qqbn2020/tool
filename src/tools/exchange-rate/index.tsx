import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Select } from '../../shared/components/Controls'
import { cached, fetchJson } from '../../shared/lib/fetch-json'

interface RateData {
  amount: number
  base: string
  date: string
  rates: Record<string, number>
}

const COMMON = ['USD', 'CNY', 'EUR', 'JPY', 'GBP', 'HKD', 'KRW', 'SGD', 'AUD', 'CAD', 'CHF']

const NAME_ZH: Record<string, string> = {
  USD: '美元', CNY: '人民币', EUR: '欧元', JPY: '日元', GBP: '英镑', HKD: '港币',
  KRW: '韩元', SGD: '新加坡元', AUD: '澳元', CAD: '加元', CHF: '瑞郎',
  A: '澳元', BRL: '巴西雷亚尔', CZK: '捷克克朗', DKK: '丹麦克朗', HUF: '匈牙利福林',
  IDR: '印尼盾', INR: '印度卢比', ISK: '冰岛克朗', ILS: '以色列谢克尔', MXN: '墨西哥比索',
  MYR: '马来西亚林吉特', NOK: '挪威克朗', NZD: '新西兰元', PHP: '菲律宾比索', PLN: '波兰兹罗提',
  RON: '罗马尼亚列伊', SEK: '瑞典克朗', THB: '泰铢', TRY: '土耳其里拉', ZAR: '南非兰特',
}

export default function ExchangeRateTool() {
  const [currencies, setCurrencies] = useState<string[]>(COMMON)
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('CNY')
  const [amount, setAmount] = useState('1')
  const [date, setDate] = useState('')
  const [data, setData] = useState<RateData | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchJson<Record<string, string>>('https://api.frankfurter.dev/v1/currencies')
      .then((map) => setCurrencies(Object.keys(map)))
      .catch(() => { /* 保留默认币种列表 */ })
  }, [])

  const fetchRate = async () => {
    const value = Number(amount)
    if (!Number.isFinite(value) || value < 0) {
      setError('请输入有效的金额')
      return
    }
    setBusy(true)
    setError('')
    try {
      const path = date
        ? `https://api.frankfurter.dev/v1/${date}?base=${from}&symbols=${to}`
        : `https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`
      const res = await cached(path, 10 * 60 * 1000, () => fetchJson<RateData>(path))
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取汇率失败')
    } finally {
      setBusy(false)
    }
  }

  const rate = data?.rates?.[to]
  const converted = rate !== undefined && Number.isFinite(Number(amount)) ? (Number(amount) * rate) : null

  const options = currencies.map((c) => ({ value: c, label: `${c} ${NAME_ZH[c] ?? ''}`.trim() }))

  return (
    <ToolLayout title="汇率换算" description="按欧洲央行参考汇率换算 30 种货币，支持查询历史某日汇率。数据来自 Frankfurter 公共接口，需联网；仅供参考，不构成投资建议">
      <Panel title="换算">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ width: 120 }}>
            <Input value={amount} onChange={setAmount} placeholder="金额" ariaLabel="金额" />
          </div>
          <Select value={from} onChange={setFrom} options={options} ariaLabel="源货币" />
          <span className="faint">→</span>
          <Select value={to} onChange={setTo} options={options} ariaLabel="目标货币" />
          <Button onClick={() => void fetchRate()} disabled={busy}>{busy ? '查询中…' : '查询汇率'}</Button>
        </div>
        <div style={{ marginTop: 12, maxWidth: 220 }}>
          <label className="faint" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>历史日期（留空为最新）</label>
          <Input value={date} onChange={setDate} type="date" ariaLabel="历史日期" />
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {converted !== null && data && (
        <Panel title="换算结果" action={<span className="chip">{data.date}</span>}>
          <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.4 }}>
            {converted.toLocaleString('zh-CN', { maximumFractionDigits: 4 })} <span style={{ fontSize: 16 }}>{to}</span>
          </div>
          <p className="faint" style={{ margin: '8px 0 0', lineHeight: 1.7 }}>
            1 {from} = {rate?.toLocaleString('zh-CN', { maximumFractionDigits: 6 })} {to}
            {' · '}参考日期 {data.date}
          </p>
        </Panel>
      )}

      <Panel title="关于数据">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          汇率数据来自{' '}
          <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a>
          {' '}（基于欧洲央行参考汇率，公开免密钥）。查询结果会缓存 10 分钟。这是参考中间价，实际兑换会因银行/平台点差而不同，不构成投资建议。
        </p>
      </Panel>
    </ToolLayout>
  )
}
