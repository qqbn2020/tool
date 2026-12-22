import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Mode = 'solar2lunar' | 'lunar2solar'

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function LunarCalendarTool() {
  const [mode, setMode] = useState<Mode>('solar2lunar')
  const [solar, setSolar] = useState(today())
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [month, setMonth] = useState('1')
  const [day, setDay] = useState('1')
  const [leap, setLeap] = useState(false)
  const [out, setOut] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const run = async () => {
    setError(''); setOut('')
    try {
      const lunar: any = await import('lunar-typescript')
      const Solar = lunar.Solar
      const Lunar = lunar.Lunar
      if (mode === 'solar2lunar') {
        const [y, m, d] = solar.split('-').map(Number)
        if (!y || !m || !d) throw new Error('请输入完整日期')
        const s = Solar.fromYmd(y, m, d)
        const l = s.getLunar()
        setOut([
          `公历：${s.getYear()} 年 ${s.getMonth()} 月 ${s.getDay()} 日 ${s.getWeekInChinese()}`,
          `农历：${l.getYearInChinese()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`,
          `干支：${l.getYearInGanZhi()}年 ${l.getMonthInGanZhi()}月 ${l.getDayInGanZhi()}日`,
          `生肖：${l.getYearShengXiao()}　节气：${l.getJieQi() || '无'}`,
          `宜：${(typeof l.getDayYi === 'function' ? l.getDayYi() : []).slice(0, 6).join('、') || '—'}`,
          `忌：${(typeof l.getDayJi === 'function' ? l.getDayJi() : []).slice(0, 6).join('、') || '—'}`,
        ].join('\n'))
      } else {
        const y = Number(year)
        const m = Number(month)
        const d = Number(day)
        if (!y || !m || !d) throw new Error('请输入完整的农历年月日')
        const l = Lunar.fromYmd(y, leap ? -m : m, d)
        const s = l.getSolar()
        setOut([
          `农历：${l.getYearInChinese()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`,
          `对应公历：${s.getYear()} 年 ${s.getMonth()} 月 ${s.getDay()} 日 ${s.getWeekInChinese()}`,
          `干支：${l.getYearInGanZhi()}年 ${l.getMonthInGanZhi()}月 ${l.getDayInGanZhi()}日`,
          `生肖：${l.getYearShengXiao()}　节气：${l.getJieQi() || '无'}`,
        ].join('\n'))
      }
      toast('转换完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败，日期可能超出支持范围（1900–2100）')
    }
  }

  return (
    <ToolLayout description="公历与农历双向换算，附带干支、生肖、节气与当日宜忌，可用来核对生日、祭祀与节日日期">
      <Panel title="换算方式">
        <Segmented
          value={mode}
          onChange={(v) => { setMode(v); setOut(''); setError('') }}
          options={[{ value: 'solar2lunar', label: '公历 → 农历' }, { value: 'lunar2solar', label: '农历 → 公历' }]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          {mode === 'solar2lunar' ? (
            <Field label="公历日期">
              <Input type="date" value={solar} onChange={setSolar} />
            </Field>
          ) : (
            <>
              <Field label="农历年">
                <Input type="number" value={year} onChange={setYear} min={1900} max={2100} />
              </Field>
              <Field label="农历月">
                <Input type="number" value={month} onChange={setMonth} min={1} max={12} />
              </Field>
              <Field label="农历日">
                <Input type="number" value={day} onChange={setDay} min={1} max={30} />
              </Field>
              <Field label="是否闰月">
                <label className="row" style={{ gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.target.checked)} />
                  <span className="faint">{leap ? '按闰月计算' : '按平月计算'}</span>
                </label>
              </Field>
            </>
          )}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()}>开始换算</Button>
          <Button variant="ghost" onClick={() => setSolar(today())}>今天</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {out && (
        <Panel title="换算结果" action={<Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(out); toast('已复制', 'success') }}>复制</Button>}>
          <ResultBox value={out} rows={8} />
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
            节气按太阳黄经计算，与紫金山天文台出版的中国天文年历一致；宜忌取自传统历法数据，仅作参考。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
