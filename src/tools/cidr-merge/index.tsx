import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Range {
  start: number
  end: number
}

const ipToInt = (text: string): number | null => {
  const parts = text.trim().split('.')
  if (parts.length !== 4) return null
  let value = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const byte = Number(part)
    if (byte > 255) return null
    value = value * 256 + byte
  }
  return value
}

const intToIp = (value: number): string => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.')

const parseLine = (text: string): Range | string => {
  const line = text.trim()
  const cidr = line.match(/^([\d.]+)\/(\d{1,2})$/)
  if (cidr) {
    const base = ipToInt(cidr[1])
    const bits = Number(cidr[2])
    if (base === null) return `无法识别 IP：${line}`
    if (bits < 0 || bits > 32) return `掩码超出范围：${line}`
    const size = 2 ** (32 - bits)
    const start = Math.floor(base / size) * size
    return { start, end: start + size - 1 }
  }
  const range = line.match(/^([\d.]+)\s*[-~]\s*([\d.]+)$/)
  if (range) {
    const start = ipToInt(range[1])
    const end = ipToInt(range[2])
    if (start === null || end === null) return `无法识别区间：${line}`
    return start <= end ? { start, end } : { start: end, end: start }
  }
  const single = ipToInt(line)
  if (single === null) return `无法识别：${line}`
  return { start: single, end: single }
}

const rangeToCidrs = (range: Range): string[] => {
  const out: string[] = []
  let cursor = range.start
  while (cursor <= range.end) {
    let bits = 0
    while (bits < 32) {
      const size = 2 ** (bits + 1)
      if (cursor % size !== 0) break
      if (cursor + size - 1 > range.end) break
      bits += 1
    }
    const blockSize = 2 ** bits
    if (blockSize === 1) out.push(`${intToIp(cursor)}/32`)
    else out.push(`${intToIp(cursor)}/${32 - bits}`)
    cursor += blockSize
  }
  return out
}

const SAMPLE = `192.168.0.0/25
192.168.0.128/25
192.168.1.0/24
10.0.0.5/24
10.0.0.0-10.0.0.255`

export default function CidrMergeTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()

  const out = useMemo(() => {
    const errors: string[] = []
    const ranges: Range[] = []
    raw.split(/\r?\n/).forEach((line) => {
      if (!line.trim() || line.trim().startsWith('#')) return
      const parsed = parseLine(line)
      if (typeof parsed === 'string') errors.push(parsed)
      else ranges.push(parsed)
    })
    if (ranges.length === 0) return { errors, cidrs: [], merged: [] as Range[], total: 0 }
    const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end)
    const merged: Range[] = []
    for (const item of sorted) {
      const last = merged[merged.length - 1]
      if (last && item.start <= last.end + 1) {
        last.end = Math.max(last.end, item.end)
      } else {
        merged.push({ ...item })
      }
    }
    const cidrs = merged.flatMap((range) => rangeToCidrs(range))
    const total = merged.reduce((sum, range) => sum + (range.end - range.start + 1), 0)
    return { errors, cidrs, merged, total }
  }, [raw])

  return (
    <ToolLayout title="IP 段合并与展开" description="防火墙白名单、日志里筛出来的零散网段，合并成最小 CIDR 才好维护">
      <Panel
        title="输入"
        action={
          <Button variant="ghost" onClick={() => setRaw(SAMPLE)}>填入示例</Button>
        }
      >
        <Field label="每行一个 CIDR、IP 或区间" hint="支持 10.0.0.0/24、10.0.0.1、10.0.0.1-10.0.0.50">
          <TextBox value={raw} onChange={setRaw} rows={8} placeholder="192.168.0.0/24" />
        </Field>
      </Panel>

      <Panel
        title="合并结果"
        action={
          <Button
            variant="ghost"
            disabled={out.cidrs.length === 0}
            onClick={() => copyText(out.cidrs.join('\n')).then((ok) => toast(ok ? `已复制 ${out.cidrs.length} 条` : '复制失败', ok ? 'success' : 'error'))}
          >
            复制列表
          </Button>
        }
      >
        {out.cidrs.length === 0 ? (
          <p className="faint" style={{ margin: 0 }}>没有可用的 IP 段</p>
        ) : (
          <>
            <ResultBox value={out.cidrs.join('\n')} rows={Math.min(14, Math.max(4, out.cidrs.length + 1))} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 160 }}>输入段 / 合并后</td>
                  <td className="mono">{out.merged.length} 段 → {out.cidrs.length} 条 CIDR</td>
                </tr>
                <tr>
                  <td>可用地址总数</td>
                  <td className="mono">{out.total.toLocaleString('en-US')}</td>
                </tr>
                <tr>
                  <td>起止范围</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>
                    {out.merged.map((range) => `${intToIp(range.start)} ~ ${intToIp(range.end)}`).join('；')}
                  </td>
                </tr>
              </tbody>
            </table>
          </>
        )}
        {out.errors.length > 0 && (
          <div style={{ marginTop: 10 }}>
            {out.errors.map((error) => (
              <p key={error} className="faint" style={{ margin: '4px 0', color: 'var(--danger)' }}>· {error}</p>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          合并时会先按起始地址排序，相邻或重叠的段直接连起来，因此 <code className="mono">/25 + /25</code> 会还原成 <code className="mono">/24</code>。
          输出使用「最大对齐块」策略，结果是覆盖同样地址范围的最少 CIDR 条数。仅处理 IPv4；IPv6 段请用 IPv6 工具单独核对。
        </p>
      </Panel>
    </ToolLayout>
  )
}
