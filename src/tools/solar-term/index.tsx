import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const TERMS: Array<[string, number]> = [
  ['小寒', 5.4055],
  ['大寒', 20.12],
  ['立春', 3.87],
  ['雨水', 18.73],
  ['惊蛰', 5.63],
  ['春分', 20.646],
  ['清明', 4.81],
  ['谷雨', 20.1],
  ['立夏', 5.52],
  ['小满', 21.04],
  ['芒种', 5.678],
  ['夏至', 21.37],
  ['小暑', 7.108],
  ['大暑', 22.83],
  ['立秋', 7.5],
  ['处暑', 23.13],
  ['白露', 7.646],
  ['秋分', 23.042],
  ['寒露', 8.318],
  ['霜降', 23.438],
  ['立冬', 7.438],
  ['小雪', 22.36],
  ['大雪', 7.18],
  ['冬至', 21.94],
]

const today = new Date()

export default function SolarTermTool() {
  const [year, setYear] = useState(String(today.getFullYear()))

  const rows = useMemo(() => {
    const y = Math.max(1901, Math.min(2099, Number(year) || today.getFullYear()))
    const yy = y % 100
    const leapAdjust = Math.floor(yy / 4)
    return TERMS.map(([name, constant], index) => {
      const month = Math.floor(index / 2) + 1
      const day = Math.floor(yy * 0.2422 + constant) - leapAdjust
      const date = new Date(Date.UTC(y, month - 1, day))
      return {
        name,
        month,
        day: date.getUTCDate(),
        date,
        key: `${String(month).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`,
      }
    })
  }, [year])

  const timeline = useMemo(() => {
    const now = new Date()
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const candidates = rows
      .map(row => new Date(Number(year), row.month - 1, row.day))
      .sort((a, b) => a.getTime() - b.getTime())
    const next = candidates.find(date => date.getTime() >= base.getTime())
    if (!next) return null
    const index = candidates.indexOf(next)
    const term = rows.find(row => row.month === next.getMonth() + 1 && row.day === next.getDate())
    const days = Math.round((next.getTime() - base.getTime()) / 86400000)
    return {
      name: term?.name ?? '',
      dateText: `${year}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`,
      days,
      remaining: candidates.length - index - 1,
    }
  }, [rows, year])

  return (
    <ToolLayout
      title="二十四节气日期"
      description="输入年份，得到全年 24 个节气落在哪一天，并算出距离下一个节气还有几天"
    >
      <Panel title="年份">
        <Field label="公历年份" hint="支持 1901–2099，公式在个别年份有一天的误差">
          <Input value={year} onChange={setYear} type="number" min={1901} max={2099} step={1} />
        </Field>
        {timeline && (
          <div className="faint" style={{ fontSize: 13, marginTop: 4 }}>
            当前年份下一个节气：{timeline.name} · {timeline.dateText} · 还有{' '}
            <strong style={{ color: 'var(--text)' }}>{timeline.days}</strong> 天
          </div>
        )}
      </Panel>

      <Panel title={`${year} 年节气表`} action={<span className="chip">共 24 个</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>节气</th>
              <th>日期</th>
              <th>季节</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const season = index < 2 ? '冬' : index < 8 ? '春' : index < 14 ? '夏' : index < 20 ? '秋' : '冬'
              return (
                <tr key={row.name}>
                  <td className="faint">{index + 1}</td>
                  <td>{row.name}</td>
                  <td className="mono">
                    {year}-{row.key}
                  </td>
                  <td className="faint">{season}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>

      <Panel title="速记">
        <div className="faint" style={{ fontSize: 13, lineHeight: 2 }}>
          春雨惊春清谷天，夏满芒夏暑相连，秋处露秋寒霜降，冬雪雪冬小大寒。
          <br />
          每月两个节气，前者为「节」、后者为「气」，合称节气；立春、春分、立夏、夏至、立秋、秋分、立冬、冬至是八个季节节点。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>节气是地球在公转轨道上每走 15° 的时刻，本质是天文时刻而非整天，所以精确时刻会落在某一天的几点几分。</li>
          <li>本工具用通行的 Y·0.2422 + C 公式推算日期，未计算具体时刻，个别年份可能与官方日历差一天。</li>
          <li>需要精确到分钟或用于历法出版时，请查紫金山天文台发布的《中国天文年历》。</li>
          <li>公式的 C 常数按世纪分段，本工具用的是 21 世纪值，1901–2000 年的结果仅供参考。</li>
          <li>节气与农历月份并非一一对应，闰月就是靠「无中气之月」来定的。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
