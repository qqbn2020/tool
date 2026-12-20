import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parseSeries = (text: string) =>
  text
    .split(/[\s,;，、]+/)
    .map(s => Number(s))
    .filter(v => Number.isFinite(v))

const sma = (data: number[], w: number) => {
  const out: (number | null)[] = []
  let sum = 0
  for (let i = 0; i < data.length; i++) {
    sum += data[i]
    if (i >= w) sum -= data[i - w]
    out.push(i >= w - 1 ? sum / w : null)
  }
  return out
}

const wma = (data: number[], w: number) => {
  const denom = (w * (w + 1)) / 2
  return data.map((_, i) => {
    if (i < w - 1) return null
    let acc = 0
    for (let k = 0; k < w; k++) acc += data[i - w + 1 + k] * (k + 1)
    return acc / denom
  })
}

const ema = (data: number[], w: number) => {
  const alpha = 2 / (w + 1)
  const out: (number | null)[] = []
  let prev: number | null = null
  data.forEach((v, i) => {
    if (i < w - 1) {
      out.push(null)
      return
    }
    if (prev === null) {
      let sum = 0
      for (let k = 0; k < w; k++) sum += data[i - k]
      prev = sum / w
    } else {
      prev = alpha * v + (1 - alpha) * prev
    }
    out.push(prev)
  })
  return out
}

export default function MovingAverageTool() {
  const [input, setInput] = useState('12, 15, 14, 18, 20, 19, 22, 25, 24, 28, 30, 29')
  const [win, setWin] = useState('3')
  const [mode, setMode] = useState<'sma' | 'wma' | 'ema' | 'all'>('all')
  const toast = useToast()

  const data = useMemo(() => parseSeries(input), [input])
  const w = Math.max(2, Math.min(50, Number(win) || 3))

  const result = useMemo(() => {
    const s = sma(data, w)
    const we = wma(data, w)
    const e = ema(data, w)
    const last = (arr: (number | null)[]) => {
      for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return arr[i] as number
      return null
    }
    return { s, we, e, lastS: last(s), lastW: last(we), lastE: last(e) }
  }, [data, w])

  const text = useMemo(() => {
    if (data.length < 2) return '请至少输入 2 个数值'
    const lines: string[] = []
    lines.push(`数据 ${data.length} 个，窗口 ${w}`)
    lines.push('')
    const header = ['序号', '数值', 'SMA', 'WMA', 'EMA'].join('\t')
    lines.push(header)
    data.forEach((v, i) => {
      const f = (x: number | null) => (x === null ? '—' : x.toFixed(3))
      lines.push(`${i + 1}\t${v}\t${f(result.s[i])}\t${f(result.we[i])}\t${f(result.e[i])}`)
    })
    lines.push('')
    if (result.lastS !== null) lines.push(`最新 SMA(${w}) = ${result.lastS.toFixed(3)}`)
    if (result.lastW !== null) lines.push(`最新 WMA(${w}) = ${result.lastW.toFixed(3)}`)
    if (result.lastE !== null) lines.push(`最新 EMA(${w}) = ${result.lastE.toFixed(3)}`)
    const lastValue = data[data.length - 1]
    if (result.lastS !== null) {
      const trend = lastValue > result.lastS ? '高于均线（偏强）' : lastValue < result.lastS ? '低于均线（偏弱）' : '与均线持平'
      lines.push(`\n最新值 ${lastValue} ${trend}`)
    }
    return lines.join('\n')
  }, [data, w, result])

  const showCol = (k: 'sma' | 'wma' | 'ema') => mode === 'all' || mode === k

  return (
    <ToolLayout title="移动平均计算" description="对一串数值计算 SMA、WMA、EMA 三种移动平均，并标出最新值与均线的关系。">
      <Panel title="参数">
        <div className="grid2">
          <Field label="窗口长度" hint="2 – 50">
            <Input value={win} onChange={setWin} type="number" min={2} max={50} ariaLabel="窗口" />
          </Field>
          <Field label="展示">
            <Segmented
              value={mode}
              onChange={v => setMode(v as 'sma' | 'wma' | 'ema' | 'all')}
              options={[
                { value: 'all', label: '全部' },
                { value: 'sma', label: 'SMA' },
                { value: 'wma', label: 'WMA' },
                { value: 'ema', label: 'EMA' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="数据">
        <Field label="数值序列" hint="支持空格、逗号、顿号分隔">
          <TextBox value={input} onChange={setInput} rows={5} />
        </Field>
        <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{data.length} 个数值</span>
          {result.lastS !== null && <span className="chip chip-ok mono">SMA {result.lastS.toFixed(2)}</span>}
          {result.lastW !== null && <span className="chip mono">WMA {result.lastW.toFixed(2)}</span>}
          {result.lastE !== null && <span className="chip mono">EMA {result.lastE.toFixed(2)}</span>}
        </div>
      </Panel>

      <Panel title="逐点结果">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>数值</th>
              {showCol('sma') && <th>SMA</th>}
              {showCol('wma') && <th>WMA</th>}
              {showCol('ema') && <th>EMA</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((v, i) => (
              <tr key={i}>
                <td className="mono">{i + 1}</td>
                <td className="mono">{v}</td>
                {showCol('sma') && <td className="mono">{result.s[i] === null ? '—' : result.s[i]?.toFixed(3)}</td>}
                {showCol('wma') && <td className="mono">{result.we[i] === null ? '—' : result.we[i]?.toFixed(3)}</td>}
                {showCol('ema') && <td className="mono">{result.e[i] === null ? '—' : result.e[i]?.toFixed(3)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>SMA 是等权平均；WMA 给近端更高权重（权重 1、2、…、w）；EMA 用 α = 2/(w+1) 做递推，反应最快。</li>
          <li>前 w−1 个点没有完整窗口，因此显示为空，这是正常现象。</li>
          <li>EMA 的第一个有效值用前 w 个数的简单平均做种子，与多数行情软件一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
