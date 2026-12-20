import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

type Mode = 'int' | 'normal' | 'shuffle' | 'sample'

const randomUint32 = (): number => {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0]
}

const randomFloat = (): number => randomUint32() / 4294967296

export default function RandomTool() {
  const [mode, setMode] = useState<Mode>('int')
  const [min, setMin] = useState('1')
  const [max, setMax] = useState('100')
  const [count, setCount] = useState('10')
  const [unique, setUnique] = useState<'yes' | 'no'>('no')
  const [mean, setMean] = useState('0')
  const [sd, setSd] = useState('1')
  const [list, setList] = useState('苹果\n香蕉\n橙子\n西瓜\n葡萄\n芒果')
  const toast = useToast()

  const [output, setOutput] = useState<string[]>([])
  const [error, setError] = useState('')

  const run = () => {
    setError('')
    const n = Number(count)
    if (mode === 'int') {
      const lo = Math.ceil(Number(min))
      const hi = Math.floor(Number(max))
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || hi < lo) {
        setOutput([])
        setError('区间需为整数且最大值不小于最小值')
        return
      }
      if (!Number.isInteger(n) || n < 1 || n > 1000) {
        setOutput([])
        setError('数量需为 1–1000 的整数')
        return
      }
      const span = hi - lo + 1
      if (unique === 'yes' && n > span) {
        setOutput([])
        setError(`区间内只有 ${span} 个整数，无法生成 ${n} 个不重复值`)
        return
      }
      const results: number[] = []
      const used = new Set<number>()
      while (results.length < n) {
        const value = lo + Math.floor(randomFloat() * span)
        if (unique === 'yes') {
          if (used.has(value)) continue
          used.add(value)
        }
        results.push(value)
      }
      setOutput(results.map(String))
      return
    }

    if (mode === 'normal') {
      const mu = Number(mean)
      const sigma = Number(sd)
      if (!Number.isFinite(mu) || !(sigma > 0)) {
        setOutput([])
        setError('均值需为数字，标准差需大于 0')
        return
      }
      if (!Number.isInteger(n) || n < 1 || n > 1000) {
        setOutput([])
        setError('数量需为 1–1000 的整数')
        return
      }
      const results: string[] = []
      for (let index = 0; index < n; index++) {
        const u1 = Math.max(randomFloat(), Number.MIN_VALUE)
        const u2 = randomFloat()
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
        results.push((mu + sigma * z).toFixed(4))
      }
      setOutput(results)
      return
    }

    const items = list
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    if (items.length === 0) {
      setOutput([])
      setError('请先输入待处理的列表，每行一项')
      return
    }
    const pool = [...items]
    for (let index = pool.length - 1; index > 0; index--) {
      const swap = Math.floor(randomFloat() * (index + 1))
      ;[pool[index], pool[swap]] = [pool[swap], pool[index]]
    }
    if (mode === 'shuffle') {
      setOutput(pool)
      return
    }
    const size = Number(count)
    if (!Number.isInteger(size) || size < 1 || size > items.length) {
      setOutput([])
      setError(`抽样数量需在 1–${items.length} 之间`)
      return
    }
    setOutput(pool.slice(0, size))
  }

  useEffect(() => {
    run()
    // 首次进入自动生成一批，避免空面板
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <ToolLayout title="随机数与抽样" description="区间随机、正态随机、洗牌与抽样，随机源来自 Web Crypto">
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={(next) => {
            setMode(next)
            setOutput([])
            setError('')
          }}
          options={[
            { value: 'int', label: '区间整数' },
            { value: 'normal', label: '正态随机' },
            { value: 'shuffle', label: '列表洗牌' },
            { value: 'sample', label: '无放回抽样' },
          ]}
        />

        {(mode === 'int' || mode === 'normal') && (
          <div className="row" style={{ marginTop: 14, gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {mode === 'int' && (
              <>
                <Field label="最小值" inline>
                  <Input value={min} onChange={setMin} type="number" ariaLabel="最小值" />
                </Field>
                <Field label="最大值" inline>
                  <Input value={max} onChange={setMax} type="number" ariaLabel="最大值" />
                </Field>
              </>
            )}
            {mode === 'normal' && (
              <>
                <Field label="均值 μ" inline>
                  <Input value={mean} onChange={setMean} type="number" ariaLabel="均值" />
                </Field>
                <Field label="标准差 σ" inline>
                  <Input value={sd} onChange={setSd} type="number" ariaLabel="标准差" />
                </Field>
              </>
            )}
            <Field label="数量" inline>
              <Input value={count} onChange={setCount} type="number" ariaLabel="数量" />
            </Field>
            {mode === 'int' && (
              <Segmented
                value={unique}
                onChange={setUnique}
                options={[
                  { value: 'no', label: '可重复' },
                  { value: 'yes', label: '不重复' },
                ]}
              />
            )}
          </div>
        )}

        {(mode === 'shuffle' || mode === 'sample') && (
          <>
            <div style={{ marginTop: 12 }}>
              <TextBox value={list} onChange={setList} rows={6} placeholder="每行一项" />
            </div>
            {mode === 'sample' && (
              <div className="row" style={{ marginTop: 12 }}>
                <Field label="抽取数量" inline>
                  <Input value={count} onChange={setCount} type="number" ariaLabel="抽取数量" />
                </Field>
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button onClick={run}>生成</Button>
            <Button
              variant="ghost"
              disabled={!output.length}
              onClick={async () => {
                if (await copyText(output.join('\n'))) toast('已复制', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        {error ? (
          <p className="faint">{error}</p>
        ) : output.length ? (
          <div className="mono" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {output.map((item, index) => (
              <span key={`${item}-${index}`} className="chip">
                {item}
              </span>
            ))}
          </div>
        ) : (
          <p className="faint">点「生成」出结果。</p>
        )}
      </Panel>
    </ToolLayout>
  )
}
