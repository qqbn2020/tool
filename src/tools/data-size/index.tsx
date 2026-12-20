import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { fmt } from '../../shared/lib/expr'

const toBytes = (value: number, unit: string): number => {
  const base = unit.endsWith('iB') || unit === 'B' ? 1024 : 1000
  const map: Record<string, number> = { B: 1 }
  const prefix = ['Ki', 'Mi', 'Gi', 'Ti', 'Pi']
  const decimal = ['K', 'M', 'G', 'T', 'P']
  if (unit === 'B') return value
  for (let index = 0; index < decimal.length; index++) {
    map[`${decimal[index]}B`] = Math.pow(1000, index + 1)
    map[`${prefix[index]}B`] = Math.pow(1024, index + 1)
  }
  map.bit = 1 / 8
  map.Kbit = 1000 / 8
  map.Mbit = 1e6 / 8
  map.Gbit = 1e9 / 8
  return value * (map[unit] ?? base)
}

const human = (bytes: number): string => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let value = bytes
  let index = 0
  while (value >= 1000 && index < units.length - 1) {
    value /= 1000
    index += 1
  }
  return `${Number(value.toFixed(4))} ${units[index]}`
}

const humanIec = (bytes: number): string => {
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  let value = bytes
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${Number(value.toFixed(4))} ${units[index]}`
}

export default function DataSizeTool() {
  const [value, setValue] = useState('100')
  const [unit, setUnit] = useState('MB')
  const [bitrate, setBitrate] = useState('8')
  const [speed, setSpeed] = useState('100')

  const out = useMemo(() => {
    const amount = Number(value)
    if (!Number.isFinite(amount)) return { error: '请输入数字', rows: [] as [string, string][], calc: [] as [string, string][] }
    const bytes = toBytes(amount, unit)
    const rows: [string, string][] = [
      ['字节 B', fmt(Math.round(bytes), 15)],
      ['bit', fmt(Math.round(bytes * 8), 15)],
      ['十进制（1000 进制）', human(bytes)],
      ['二进制（1024 进制）', humanIec(bytes)],
      ['KB / KiB', `${fmt(bytes / 1000, 10)} / ${fmt(bytes / 1024, 10)}`],
      ['MB / MiB', `${fmt(bytes / 1e6, 10)} / ${fmt(bytes / 1024 ** 2, 10)}`],
      ['GB / GiB', `${fmt(bytes / 1e9, 10)} / ${fmt(bytes / 1024 ** 3, 10)}`],
      ['TB / TiB', `${fmt(bytes / 1e12, 10)} / ${fmt(bytes / 1024 ** 4, 10)}`],
    ]
    const calc: [string, string][] = []
    const rate = Number(bitrate)
    if (Number.isFinite(rate) && rate > 0) {
      const seconds = (bytes * 8) / (rate * 1e6)
      calc.push(['按码率算传输/时长（码率 Mbps）', `${fmt(seconds, 6)} 秒 = ${(seconds / 60).toFixed(2)} 分钟`])
    }
    const bandwidth = Number(speed)
    if (Number.isFinite(bandwidth) && bandwidth > 0) {
      const seconds = (bytes * 8) / (bandwidth * 1e6)
      calc.push(['按带宽算下载耗时（带宽 Mbps）', `${fmt(seconds, 6)} 秒（理想值，实际打 8 折更接近）`])
    }
    return { error: '', rows, calc }
  }, [value, unit, bitrate, speed])

  return (
    <ToolLayout title="存储与带宽换算" description="字节、bit、十进制与二进制单位一次对齐，顺便算传输耗时">
      <Panel title="输入">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数值" inline>
            <Input value={value} onChange={setValue} type="number" ariaLabel="数值" />
          </Field>
          <Field label="单位" inline>
            <Input value={unit} onChange={setUnit} placeholder="MB" ariaLabel="单位" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {['B', 'KB', 'KiB', 'MB', 'MiB', 'GB', 'GiB', 'TB', 'bit', 'Mbit'].map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', border: 'none' }}
              onClick={() => setUnit(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          硬盘厂商标 1 TB = 1000 GB，操作系统按 1024 进制显示，所以 1 TB 硬盘插上只显示约 931 GiB——差的不是容量，是进制。
        </p>
      </Panel>

      <Panel title="换算结果">
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 260 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="传输与耗时">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="码率（Mbps）" hint="视频码率 / 网络带宽" inline>
            <Input value={bitrate} onChange={setBitrate} type="number" ariaLabel="码率" />
          </Field>
          <Field label="带宽（Mbps）" inline>
            <Input value={speed} onChange={setSpeed} type="number" ariaLabel="带宽" />
          </Field>
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            {out.calc.map(([label, cell]) => (
              <tr key={label}>
                <td style={{ width: 300 }}>{label}</td>
                <td className="mono">{cell}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          注意 Mbps 与 MB/s 差 8 倍：100 Mbps 宽带理论下载上限约 12.5 MB/s，而不是 100 MB/s。
        </p>
      </Panel>
    </ToolLayout>
  )
}
