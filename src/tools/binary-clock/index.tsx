import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'

const pad = (value: number) => String(value).padStart(2, '0')

/** 把一个 0–9 的数字显示成 4 位 BCD（高位在上） */
const bits = (value: number) => [8, 4, 2, 1].map((weight) => ((value & weight) === weight ? 1 : 0))

export default function BinaryClockTool() {
  const [now, setNow] = useState(() => new Date())
  const [live, setLive] = useState(true)
  const [manual, setManual] = useState(() => `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}:${pad(new Date().getSeconds())}`)

  useEffect(() => {
    if (!live) return
    const timer = setInterval(() => {
      const next = new Date()
      setNow(next)
      setManual(`${pad(next.getHours())}:${pad(next.getMinutes())}:${pad(next.getSeconds())}`)
    }, 1000)
    return () => clearInterval(timer)
  }, [live])

  const out = useMemo(() => {
    let target = now
    if (!live) {
      const match = manual.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
      if (match) {
        target = new Date()
        target.setHours(Number(match[1]), Number(match[2]), Number(match[3] ?? 0), 0)
      }
    }
    const h = target.getHours()
    const m = target.getMinutes()
    const s = target.getSeconds()
    const digits = [Math.floor(h / 10), h % 10, Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10]
    const columns = digits.map((digit) => ({ digit, bits: bits(digit) }))
    const text = `时间：${pad(h)}:${pad(m)}:${pad(s)}
BCD 二进制（每位 4 bit）：
  ${pad(h)} : ${columns[0].bits.join('')} ${columns[1].bits.join('')}
  ${pad(m)} : ${columns[2].bits.join('')} ${columns[3].bits.join('')}
  ${pad(s)} : ${columns[4].bits.join('')} ${columns[5].bits.join('')}

整数编码：
  时 = ${h} = ${h.toString(2).padStart(5, '0')}b
  分 = ${m} = ${m.toString(2).padStart(6, '0')}b
  秒 = ${s} = ${s.toString(2).padStart(6, '0')}b`
    return { h, m, s, columns, text }
  }, [live, manual, now])

  return (
    <ToolLayout title="二进制时钟" description="BCD 版二进制钟：每列 4 个灯代表 8/4/2/1，六列分别是时十位、时个位、分十位、分个位、秒十位、秒个位">
      <Panel title="时间">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Button variant={live ? 'primary' : 'ghost'} onClick={() => setLive(true)}>跟随当前时间</Button>
          <Button variant={live ? 'ghost' : 'primary'} onClick={() => setLive(false)}>手动输入</Button>
          <Field label="时分秒" inline hint="HH:MM 或 HH:MM:SS">
            <Input
              value={manual}
              onChange={(value) => {
                setLive(false)
                setManual(value)
              }}
              ariaLabel="时间"
              style={{ width: 140 }}
            />
          </Field>
          <div className="chip mono" style={{ fontSize: 15 }}>{pad(out.h)}:{pad(out.m)}:{pad(out.s)}</div>
        </div>
      </Panel>

      <Panel title="BCD 点阵">
        <div className="row" style={{ gap: 18, alignItems: 'flex-end', padding: '10px 0' }}>
          {out.columns.map((column, index) => (
            <div key={index} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: column.bits[row] ? 'var(--accent)' : 'var(--surface-3)',
                    boxShadow: column.bits[row] ? '0 0 10px color-mix(in srgb, var(--accent) 55%, transparent)' : 'none',
                  }}
                />
              ))}
              <span className="mono faint" style={{ fontSize: 12 }}>{column.digit}</span>
              {index % 2 === 1 && index < 5 && <span style={{ fontSize: 12 }}>:</span>}
            </div>
          ))}
        </div>
        <p className="faint" style={{ margin: '6px 0 0', fontSize: 13 }}>
          每列从上到下分别是 8、4、2、1；点亮的灯相加就是这个十进制数字。例如 9 = 8 + 1，亮第一和最后一盏。
        </p>
      </Panel>

      <Panel title="编码">
        <ResultBox value={out.text} rows={12} />
      </Panel>
    </ToolLayout>
  )
}
