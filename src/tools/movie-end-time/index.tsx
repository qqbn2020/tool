import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toMinutes = (s: string) => {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(s.trim())
  if (!m) return NaN
  return Number(m[1]) * 60 + Number(m[2])
}

const fmt = (mins: number) => {
  const day = Math.floor(mins / 1440)
  const rest = ((mins % 1440) + 1440) % 1440
  const h = Math.floor(rest / 60)
  const m = rest % 60
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return day > 0 ? `${clock}（次日）` : clock
}

export default function MovieEndTimeTool() {
  const [start, setStart] = useState('19:30')
  const [runtime, setRuntime] = useState('128')
  const [trailers, setTrailers] = useState('15')
  const [credits, setCredits] = useState('8')
  const [scene, setScene] = useState('2')
  const toast = useToast()

  const result = useMemo(() => {
    const s = toMinutes(start)
    if (!Number.isFinite(s)) return { ok: false as const, error: '开场时间请填 HH:MM' }
    const run = Math.max(0, Number(runtime) || 0)
    const pre = Math.max(0, Number(trailers) || 0)
    const cred = Math.max(0, Number(credits) || 0)
    const sceneOffset = Math.max(0, Number(scene) || 0)
    const featureStart = s + pre
    const creditsStart = featureStart + run
    const end = creditsStart + cred
    const firstScene = end - Math.max(0, Math.min(sceneOffset, cred))
    return {
      ok: true as const,
      rawStart: s, featureStart, creditsStart, end, firstScene,
      pre, run, cred,
      total: end - s,
    }
  }, [start, runtime, trailers, credits, scene])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`开场 ${start}`)
    lines.push(`正片开始：${fmt(result.featureStart)}（含 ${result.pre} 分钟广告与预告）`)
    lines.push(`正片时长：${result.run} 分钟`)
    lines.push(`字幕开始：${fmt(result.creditsStart)}`)
    lines.push(`片尾字幕 ${result.cred} 分钟，散场：${fmt(result.end)}`)
    lines.push('')
    lines.push(`彩蛋通常在字幕开始后 ${Math.max(0, Number(scene) || 0)} 分钟附近，即 ${fmt(result.firstScene)} 左右，坐等即可。`)
    lines.push(`从进场到散场共 ${result.total} 分钟（${(result.total / 60).toFixed(2)} 小时）`)
    lines.push('')
    lines.push('实用提示：')
    lines.push('  · 提前 10–15 分钟到场取票、买爆米花，否则会错过正片开头。')
    lines.push('  · 片尾字幕若很长，彩蛋可能在中段或最末尾，不建议提前离场。')
    lines.push('  · 散场后如要赶末班车，把上面的散场时间再留 15 分钟余量。')
    return lines.join('\n')
  }, [result, start, scene])

  return (
    <ToolLayout title="电影散场时间" description="按开场时间、正片时长与片尾字幕，算正片开始、字幕开始与散场时间。">
      <Panel title="场次信息">
        <div className="grid2">
          <Field label="开场时间" hint="影票上的放映时间"><Input value={start} onChange={setStart} placeholder="19:30" ariaLabel="开场时间" /></Field>
          <Field label="正片时长（分钟）" hint="豆瓣/猫眼的片长"><Input value={runtime} onChange={setRuntime} type="number" min={0} ariaLabel="正片时长" /></Field>
          <Field label="广告与预告（分钟）" hint="国内影院常见 10–20 分钟"><Input value={trailers} onChange={setTrailers} type="number" min={0} ariaLabel="广告预告" /></Field>
          <Field label="片尾字幕（分钟）"><Input value={credits} onChange={setCredits} type="number" min={0} ariaLabel="片尾字幕" /></Field>
        </div>
        <Field label="彩蛋出现时间（字幕开始后第几分钟）" hint="不确定时填 0，只显示散场时间">
          <Input value={scene} onChange={setScene} type="number" min={0} ariaLabel="彩蛋时间" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="时间线">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip mono">正片 {fmt(result.featureStart)}</span>
              <span className="chip mono">字幕 {fmt(result.creditsStart)}</span>
              <span className="chip chip-ok mono">散场 {fmt(result.end)}</span>
              <span className="chip mono">共 {result.total} 分钟</span>
            </div>
          </Panel>

          <Panel title="明细">
            <table className="data-table">
              <thead><tr><th>节点</th><th>时间</th><th>说明</th></tr></thead>
              <tbody>
                <tr><td>开场</td><td className="mono">{start}</td><td className="faint">票面放映时间</td></tr>
                <tr><td>正片开始</td><td className="mono">{fmt(result.featureStart)}</td><td className="faint">广告与预告 {result.pre} 分钟</td></tr>
                <tr><td>字幕开始</td><td className="mono">{fmt(result.creditsStart)}</td><td className="faint">正片 {result.run} 分钟</td></tr>
                <tr><td>散场</td><td className="mono">{fmt(result.end)}</td><td className="faint">含字幕 {result.cred} 分钟</td></tr>
              </tbody>
            </table>
          </Panel>
        </>
      )}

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
          <li>国内影院的广告与预告通常 10–20 分钟，这也是「晚到十分钟还能赶上正片」的原因。</li>
          <li>片长一般不含字幕，漫威等片的片尾字幕常达 8–12 分钟，彩蛋多在中段或最末。</li>
          <li>跨零点场次会标注「次日」，方便安排接送与末班车。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
