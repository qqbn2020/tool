import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Entry {
  key: string
  name: string
  url: string
  size: number
  width: number
  height: number
  hash: bigint
  bits: string
}

interface Group {
  items: Entry[]
  maxDistance: number
}

const popcount = (value: bigint) => {
  let count = 0
  let v = value
  while (v > 0n) {
    if (v & 1n) count += 1
    v >>= 1n
  }
  return count
}

const distance = (a: bigint, b: bigint) => popcount(a ^ b)

/** 差异哈希：9×8 灰度图横向比较，得到 64 位指纹 */
const dHash = (img: HTMLImageElement): { hash: bigint; bits: string } => {
  const canvas = document.createElement('canvas')
  canvas.width = 9
  canvas.height = 8
  const ctx = canvas.getContext('2d')
  if (!ctx) return { hash: 0n, bits: '0'.repeat(64) }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, 9, 8)
  const { data } = ctx.getImageData(0, 0, 9, 8)
  const gray: number[] = []
  for (let i = 0; i < 9 * 8; i++) {
    const p = i * 4
    gray.push(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114)
  }
  let hash = 0n
  let bits = ''
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = gray[y * 9 + x]
      const right = gray[y * 9 + x + 1]
      hash = (hash << 1n) | (left > right ? 1n : 0n)
      bits += left > right ? '1' : '0'
    }
  }
  return { hash, bits }
}

export default function ImagePhashTool() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [threshold, setThreshold] = useState(6)
  const [groups, setGroups] = useState<Group[]>([])
  const [scanned, setScanned] = useState(0)
  const [busy, setBusy] = useState(false)
  const urlsRef = useRef<string[]>([])

  useEffect(() => () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const addFiles = async (files: File[]) => {
    setBusy(true)
    try {
      const next: Entry[] = []
      for (let index = 0; index < files.length; index++) {
        const file = files[index]
        const url = URL.createObjectURL(file)
        urlsRef.current.push(url)
        const img = await new Promise<HTMLImageElement | null>((resolve) => {
          const image = new Image()
          image.onload = () => resolve(image)
          image.onerror = () => resolve(null)
          image.src = url
        })
        if (!img) continue
        const { hash, bits } = dHash(img)
        next.push({
          key: `${file.name}-${file.size}-${index}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          url,
          size: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
          hash,
          bits,
        })
        setScanned(next.length)
      }
      setEntries((prev) => [...prev, ...next])
      setGroups([])
    } finally {
      setBusy(false)
      setScanned(0)
    }
  }

  const cluster = () => {
    const list = entries.slice()
    const result: Group[] = []
    for (const entry of list) {
      let placed = false
      for (const group of result) {
        const dist = Math.min(...group.items.map((item) => distance(item.hash, entry.hash)))
        if (dist <= threshold) {
          group.items.push(entry)
          group.maxDistance = Math.max(group.maxDistance, dist)
          placed = true
          break
        }
      }
      if (!placed) result.push({ items: [entry], maxDistance: 0 })
    }
    result.sort((a, b) => b.items.length - a.items.length || a.maxDistance - b.maxDistance)
    setGroups(result)
  }

  const clearAll = () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    urlsRef.current = []
    setEntries([])
    setGroups([])
  }

  const duplicateCount = groups.filter((group) => group.items.length > 1).length
  const duplicateFiles = groups.filter((group) => group.items.length > 1).reduce((sum, group) => sum + group.items.length - 1, 0)

  return (
    <ToolLayout title="感知哈希查重" description="批量比对图片内容指纹，找出改过尺寸、压过质量、加了滤镜的重复图，适合整理素材库">
      <Panel title="选择图片" action={<span className="chip">{entries.length} 张</span>}>
        <FilePicker
          accept="image/*"
          multiple
          iconName="image"
          label="选择图片（可多选）"
          hint="可一次几百张，处理完全在本机进行"
          busy={busy}
          onFiles={addFiles}
        />
        {busy && (
          <div className="faint" style={{ fontSize: 13, marginTop: 8 }}>
            正在计算指纹… 已完成 {scanned} 张
          </div>
        )}
      </Panel>

      <Panel title="比对设置">
        <Field
          label={`相似阈值：汉明距离 ≤ ${threshold}`}
          hint="0 表示几乎完全一致；6 左右能抓到缩放/压缩后的同图；越大越宽松"
        >
          <Range value={threshold} onChange={setThreshold} min={0} max={20} step={1} ariaLabel="相似阈值" />
        </Field>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={cluster} disabled={entries.length < 2 || busy}>开始查重</Button>
          <Button
            variant="ghost"
            onClick={() => {
              const text = entries.map((entry) => `${entry.bits}\t${entry.name}`).join('\n')
              const blob = new Blob([text], { type: 'text/plain' })
              const link = document.createElement('a')
              link.href = URL.createObjectURL(blob)
              link.download = 'image-hashes.txt'
              link.click()
              setTimeout(() => URL.revokeObjectURL(link.href), 4000)
            }}
            disabled={entries.length === 0}
          >
            导出指纹清单
          </Button>
          <Button variant="ghost" onClick={clearAll} disabled={entries.length === 0}>清空</Button>
        </div>
      </Panel>

      <Panel
        title="查重结果"
        action={
          <span className={`chip ${duplicateCount > 0 ? 'chip-warn' : 'chip-ok'}`}>
            {groups.length === 0 ? '未比对' : duplicateCount > 0 ? `${duplicateCount} 组重复 · 可省 ${duplicateFiles} 个文件` : '没有重复'}
          </span>
        }
      >
        {groups.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>选图后点「开始查重」，结果按重复程度排序</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {groups.map((group, groupIndex) => (
              <div
                key={groupIndex}
                style={{
                  border: `1px solid ${group.items.length > 1 ? 'color-mix(in srgb, var(--danger) 32%, transparent)' : 'var(--border)'}`,
                  borderRadius: 12,
                  padding: 12,
                  background: 'var(--surface-2)',
                }}
              >
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    第 {groupIndex + 1} 组 · {group.items.length} 张
                  </span>
                  <span className="chip">
                    {group.items.length > 1 ? `最大距离 ${group.maxDistance}` : '独立图片'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {group.items.map((item) => (
                    <div key={item.key} style={{ width: 132 }}>
                      <img
                        src={item.url}
                        alt={item.name}
                        style={{ width: 132, height: 100, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                      />
                      <div style={{ fontSize: 12, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.name}>
                        {item.name}
                      </div>
                      <div className="faint" style={{ fontSize: 11 }}>
                        {item.width}×{item.height} · {formatFileSize(item.size)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>使用 dHash（差异哈希）：把图缩到 9×8 灰度后比较相邻像素明暗，得到 64 位指纹。</li>
          <li>对缩放、重新压缩、轻微调色不敏感，所以能抓到「同一张图的不同版本」。</li>
          <li>纯色图、纯文字截图容易撞哈希，建议把阈值调到 2 以下再判断。</li>
          <li>整组导出的是每张图的 64 位指纹（0/1 串）与文件名，方便存档比对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
