import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toDms = (value: number, positive: string, negative: string): string => {
  const hemi = value >= 0 ? positive : negative
  const abs = Math.abs(value)
  let deg = Math.floor(abs)
  let min = Math.floor((abs - deg) * 60)
  let sec = ((abs - deg) * 60 - min) * 60
  sec = Math.round(sec * 100) / 100
  if (sec >= 60) {
    sec -= 60
    min += 1
  }
  if (min >= 60) {
    min -= 60
    deg += 1
  }
  return `${deg}°${String(min).padStart(2, '0')}'${sec.toFixed(2).padStart(5, '0')}"${hemi}`
}

const parseDms = (text: string): number | null => {
  const raw = text.trim()
  if (!raw) return null
  const hemiMatch = /([NSEWnsew])$/.exec(raw)
  const hemi = hemiMatch ? hemiMatch[1].toUpperCase() : ''
  const body = hemi ? raw.slice(0, -1) : raw
  const nums = body.match(/-?\d+(?:\.\d+)?/g)
  if (!nums || nums.length === 0) return null
  const sign = body.trim().startsWith('-') ? -1 : 1
  const deg = Math.abs(Number(nums[0]))
  const min = nums.length > 1 ? Number(nums[1]) : 0
  const sec = nums.length > 2 ? Number(nums[2]) : 0
  let value = sign * (deg + min / 60 + sec / 3600)
  if (hemi === 'S' || hemi === 'W') value = -Math.abs(value)
  if (hemi === 'N' || hemi === 'E') value = Math.abs(value)
  return Number.isFinite(value) ? value : null
}

const fmt = (value: number, digits = 6) => value.toFixed(digits)

export default function LatLonDmsTool() {
  const [mode, setMode] = useState<'toDms' | 'toDecimal'>('toDms')
  const [lat, setLat] = useState('39.9042')
  const [lon, setLon] = useState('116.4074')
  const [latText, setLatText] = useState(`39°54'15.12"N`)
  const [lonText, setLonText] = useState(`116°24'26.64"E`)
  const toast = useToast()

  const report = useMemo(() => {
    const lines: string[] = []
    if (mode === 'toDms') {
      const la = Number(lat)
      const lo = Number(lon)
      if (!Number.isFinite(la) || !Number.isFinite(lo)) return '请输入有效的十进制度数'
      if (Math.abs(la) > 90 || Math.abs(lo) > 180) return '纬度需在 ±90，经度需在 ±180 之间'
      lines.push('十进制 → 度分秒')
      lines.push(`纬度：${fmt(la)}  →  ${toDms(la, 'N', 'S')}`)
      lines.push(`经度：${fmt(lo)}  →  ${toDms(lo, 'E', 'W')}`)
      lines.push('')
      lines.push('用于 GPS / 地图搜索的写法：')
      lines.push(`${toDms(la, 'N', 'S')} ${toDms(lo, 'E', 'W')}`)
      lines.push(`${la.toFixed(6)}, ${lo.toFixed(6)}`)
      const utmZone = Math.floor((lo + 180) / 6) + 1
      lines.push('')
      lines.push(`UTM 带号：${utmZone}${la >= 0 ? 'N' : 'S'}`)
    } else {
      const la = parseDms(latText)
      const lo = parseDms(lonText)
      if (la === null || lo === null) return '无法解析，示例：39°54\'15.12"N / 116 24 26.64 E'
      if (Math.abs(la) > 90 || Math.abs(lo) > 180) return '解析结果超出范围，请检查半球字母'
      lines.push('度分秒 → 十进制')
      lines.push(`纬度：${latText.trim()}  →  ${fmt(la)}`)
      lines.push(`经度：${lonText.trim()}  →  ${fmt(lo)}`)
      lines.push('')
      lines.push(`直接粘贴：${fmt(la)}, ${fmt(lo)}`)
      lines.push(`度分写法：${Math.abs(la).toFixed(0)}°${(Math.abs(la) % 1 * 60).toFixed(4)}'`)
    }
    return lines.join('\n')
  }, [mode, lat, lon, latText, lonText])

  return (
    <ToolLayout
      title="经纬度度分秒互转"
      description="十进制度与度分秒互相转换，支持 N/S/E/W 半球字母与多种分隔写法，批量粘贴 GPS 坐标也能识别。"
    >
      <Panel title="转换方向">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'toDms' | 'toDecimal')}
          options={[
            { value: 'toDms', label: '十进制 → 度分秒' },
            { value: 'toDecimal', label: '度分秒 → 十进制' },
          ]}
        />
      </Panel>

      {mode === 'toDms' ? (
        <Panel title="十进制度">
          <div className="grid2">
            <Field label="纬度" hint="北纬为正，南纬为负">
              <Input value={lat} onChange={setLat} type="number" step={0.000001} ariaLabel="纬度" />
            </Field>
            <Field label="经度" hint="东经为正，西经为负">
              <Input value={lon} onChange={setLon} type="number" step={0.000001} ariaLabel="经度" />
            </Field>
          </div>
        </Panel>
      ) : (
        <Panel title="度分秒">
          <div className="grid2">
            <Field label="纬度" hint={`示例 39°54'15.12"N`}>
              <Input value={latText} onChange={setLatText} ariaLabel="纬度度分秒" />
            </Field>
            <Field label="经度" hint={`示例 116°24'26.64"E`}>
              <Input value={lonText} onChange={setLonText} ariaLabel="经度度分秒" />
            </Field>
          </div>
        </Panel>
      )}

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>1 度 = 60 分，1 分 = 60 秒；秒保留两位小数，约合 0.3 米精度。</li>
          <li>解析时忽略符号与空格差异，`39 54 15.12 N`、`39°54′15.12″N` 都能识别。</li>
          <li>UTM 带号按 6 度带计算，仅作参考，未做椭球投影换算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
