import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Entry {
  tag: number
  type: number
  count: number
  valueOffset: number
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }

const readEntries = (view: DataView, tiffStart: number, dirOffset: number, little: boolean): Entry[] => {
  const base = tiffStart + dirOffset
  const count = view.getUint16(base, little)
  const entries: Entry[] = []
  for (let index = 0; index < count; index++) {
    const offset = base + 2 + index * 12
    if (offset + 12 > view.byteLength) break
    entries.push({
      tag: view.getUint16(offset, little),
      type: view.getUint16(offset + 2, little),
      count: view.getUint32(offset + 4, little),
      valueOffset: view.getUint32(offset + 8, little),
    })
  }
  return entries
}

const valuePosition = (entry: Entry, tiffStart: number): number => {
  const size = (TYPE_SIZE[entry.type] ?? 1) * entry.count
  return size <= 4 ? -1 : tiffStart + entry.valueOffset
}

const readNumbers = (view: DataView, tiffStart: number, entry: Entry, little: boolean): number[] => {
  const inline = valuePosition(entry, tiffStart) === -1
  const start = inline ? tiffStart + 8 : tiffStart + entry.valueOffset
  const values: number[] = []
  const size = TYPE_SIZE[entry.type] ?? 1
  for (let index = 0; index < entry.count; index++) {
    const offset = start + index * size
    if (offset + size > view.byteLength) break
    if (entry.type === 1 || entry.type === 7) values.push(view.getUint8(offset))
    else if (entry.type === 3) values.push(view.getUint16(offset, little))
    else if (entry.type === 4) values.push(view.getUint32(offset, little))
    else if (entry.type === 9) values.push(view.getInt32(offset, little))
    else if (entry.type === 5) {
      const numerator = view.getUint32(offset, little)
      const denominator = view.getUint32(offset + 4, little)
      values.push(denominator === 0 ? 0 : numerator / denominator)
    } else if (entry.type === 10) {
      const numerator = view.getInt32(offset, little)
      const denominator = view.getInt32(offset + 4, little)
      values.push(denominator === 0 ? 0 : numerator / denominator)
    }
  }
  return values
}

const asciiAt = (view: DataView, tiffStart: number, entry: Entry): string => {
  const inline = valuePosition(entry, tiffStart) === -1
  const start = inline ? tiffStart + 8 : tiffStart + entry.valueOffset
  let text = ''
  for (let index = 0; index < entry.count; index++) {
    const code = view.getUint8(start + index)
    if (code === 0) break
    text += String.fromCharCode(code)
  }
  return text.trim()
}

interface ExifData {
  rows: [string, string][]
  gps?: { lat: number; lon: number; alt?: number }
}

const ORIENTATION: Record<number, string> = {
  1: '正常（0°）',
  2: '水平镜像',
  3: '旋转 180°',
  4: '垂直镜像',
  5: '顺时针 90° + 镜像',
  6: '顺时针 90°',
  7: '逆时针 90° + 镜像',
  8: '逆时针 90°',
}

const parseExif = (buffer: ArrayBuffer): ExifData => {
  const view = new DataView(buffer)
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) throw new Error('不是 JPEG 文件（缺少 FFD8 起始标记）')
  let offset = 2
  let tiffStart = -1
  while (offset + 4 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break
    const marker = view.getUint8(offset + 1)
    if (marker === 0xda) break
    const size = view.getUint16(offset + 2)
    if (marker === 0xe1) {
      const head = String.fromCharCode(
        view.getUint8(offset + 4),
        view.getUint8(offset + 5),
        view.getUint8(offset + 6),
        view.getUint8(offset + 7),
      )
      if (head === 'Exif') {
        tiffStart = offset + 10
        break
      }
    }
    if (size < 2) break
    offset += 2 + size
  }
  if (tiffStart === -1) throw new Error('这张图没有 EXIF（可能被压缩工具剥离，或是 PNG / WebP）')
  const byteOrder = String.fromCharCode(view.getUint8(tiffStart), view.getUint8(tiffStart + 1))
  const little = byteOrder === 'II'
  if (!little && byteOrder !== 'MM') throw new Error('EXIF 字节序标记异常')
  if (view.getUint16(tiffStart + 2, little) !== 42) throw new Error('EXIF TIFF 头校验失败')
  const ifd0Offset = view.getUint32(tiffStart + 4, little)
  const ifd0 = readEntries(view, tiffStart, ifd0Offset, little)
  const find = (entries: Entry[], tag: number) => entries.find((entry) => entry.tag === tag)

  const rows: [string, string][] = []
  const push = (label: string, value: string | undefined) => {
    if (value && value.length > 0) rows.push([label, value])
  }

  const make = find(ifd0, 0x010f)
  const model = find(ifd0, 0x0110)
  const software = find(ifd0, 0x0131)
  const dateTime = find(ifd0, 0x0132)
  const orientation = find(ifd0, 0x0112)
  push('相机厂商', make ? asciiAt(view, tiffStart, make) : undefined)
  push('相机型号', model ? asciiAt(view, tiffStart, model) : undefined)
  push('处理软件', software ? asciiAt(view, tiffStart, software) : undefined)
  push('修改时间', dateTime ? asciiAt(view, tiffStart, dateTime) : undefined)
  if (orientation) {
    const value = readNumbers(view, tiffStart, orientation, little)[0]
    push('方向', ORIENTATION[value] ?? `未知（${value}）`)
  }

  const exifPointer = find(ifd0, 0x8769)
  let lat: number | undefined
  let lon: number | undefined
  let alt: number | undefined
  if (exifPointer) {
    const exifOffset = readNumbers(view, tiffStart, exifPointer, little)[0]
    const sub = readEntries(view, tiffStart, exifOffset, little)
    const exposure = sub.find((entry) => entry.tag === 0x829a)
    const fnumber = sub.find((entry) => entry.tag === 0x829d)
    const iso = sub.find((entry) => entry.tag === 0x8827)
    const original = sub.find((entry) => entry.tag === 0x9003)
    const focal = sub.find((entry) => entry.tag === 0x920a)
    const width = sub.find((entry) => entry.tag === 0xa002)
    const height = sub.find((entry) => entry.tag === 0xa003)
    if (exposure) {
      const seconds = readNumbers(view, tiffStart, exposure, little)[0]
      push('曝光时间', seconds >= 1 ? `${seconds} 秒` : `1/${Math.round(1 / seconds)} 秒`)
    }
    if (fnumber) {
      const value = readNumbers(view, tiffStart, fnumber, little)[0]
      push('光圈', `f/${Number(value.toFixed(2))}`)
    }
    if (iso) push('ISO', String(readNumbers(view, tiffStart, iso, little)[0]))
    if (original) push('拍摄时间', asciiAt(view, tiffStart, original))
    if (focal) {
      const value = readNumbers(view, tiffStart, focal, little)[0]
      push('焦距', `${Number(value.toFixed(2))} mm`)
    }
    if (width && height) {
      push('像素尺寸', `${readNumbers(view, tiffStart, width, little)[0]} × ${readNumbers(view, tiffStart, height, little)[0]}`)
    }
  }

  const gpsPointer = find(ifd0, 0x8825)
  if (gpsPointer) {
    const gpsOffset = readNumbers(view, tiffStart, gpsPointer, little)[0]
    const gps = readEntries(view, tiffStart, gpsOffset, little)
    const latRef = gps.find((entry) => entry.tag === 0x0001)
    const latValue = gps.find((entry) => entry.tag === 0x0002)
    const lonRef = gps.find((entry) => entry.tag === 0x0003)
    const lonValue = gps.find((entry) => entry.tag === 0x0004)
    const altRef = gps.find((entry) => entry.tag === 0x0005)
    const altValue = gps.find((entry) => entry.tag === 0x0006)
    const dms = (values: number[]): number => (values[0] ?? 0) + (values[1] ?? 0) / 60 + (values[2] ?? 0) / 3600
    if (latValue && lonValue) {
      const latSign = latRef && asciiAt(view, tiffStart, latRef).toUpperCase() === 'S' ? -1 : 1
      const lonSign = lonRef && asciiAt(view, tiffStart, lonRef).toUpperCase() === 'W' ? -1 : 1
      lat = dms(readNumbers(view, tiffStart, latValue, little)) * latSign
      lon = dms(readNumbers(view, tiffStart, lonValue, little)) * lonSign
      push('GPS 坐标', `${lat.toFixed(6)}, ${lon.toFixed(6)}`)
      if (altValue) {
        const value = readNumbers(view, tiffStart, altValue, little)[0]
        alt = altRef && readNumbers(view, tiffStart, altRef, little)[0] === 1 ? -value : value
        push('海拔', `${alt.toFixed(1)} 米`)
      }
    }
  }

  if (rows.length === 0) throw new Error('成功找到 EXIF 段，但没有可展示的字段（可能只写了缩略图信息）')
  return { rows, gps: lat !== undefined && lon !== undefined ? { lat, lon, alt } : undefined }
}

export default function ExifTool() {
  const [name, setName] = useState('')
  const [size, setSize] = useState(0)
  const [error, setError] = useState('')
  const [data, setData] = useState<ExifData | null>(null)
  const toast = useToast()

  const text = useMemo(() => (data ? data.rows.map(([label, value]) => `${label}: ${value}`).join('\n') : ''), [data])

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setName(file.name)
    setSize(file.size)
    setError('')
    setData(null)
    try {
      setData(parseExif(await file.arrayBuffer()))
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析失败')
    }
  }

  return (
    <ToolLayout title="图片 EXIF 读取" description="选一张 JPEG，读出相机、拍摄参数与 GPS；解析全在本地，图片不上传">
      <Panel
        title="选择图片"
        action={
          data ? (
            <Button variant="ghost" onClick={() => copyText(text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
              复制全部
            </Button>
          ) : undefined
        }
      >
        <FilePicker
          accept="image/jpeg,image/jpg"
          iconName="image"
          label="选择 JPEG 图片"
          hint="仅支持 JPG / JPEG，也可直接把图片拖进来"
          fileName={name}
          fileMeta={name ? formatFileSize(size) : undefined}
          onFiles={(files) => handleFile(files[0])}
        />
        {name && (
          <p className="faint" style={{ marginTop: 10 }}>仅在本页解析，不会发起任何网络请求。</p>
        )}
      </Panel>

      {error && (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{error}</p>
          <p className="faint" style={{ marginTop: 8 }}>
            常见原因：图片是 PNG / WebP、被社交平台压缩后剥离了元数据、或本身就没有 EXIF（截图通常没有）。
          </p>
        </Panel>
      )}

      {data && (
        <Panel title="EXIF 信息">
          <table className="data-table">
            <tbody>
              {data.rows.map(([label, value]) => (
                <tr key={label}>
                  <td style={{ width: 180 }}>{label}</td>
                  <td className="mono">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.gps && (
            <p className="faint" style={{ marginTop: 10 }}>
              这张图带着 GPS 坐标，直接发出去等于公开拍摄地点；如需分享，先剥离元数据再发。
            </p>
          )}
        </Panel>
      )}
    </ToolLayout>
  )
}
