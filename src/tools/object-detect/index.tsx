import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, ResultBox, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { copyText } from '../../shared/lib/clipboard'
import { detectFaces, detectObjects, type Box } from './detect'

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#6366f1']

const canvasToBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, 0.95)
    } catch {
      resolve(null)
    }
  })

export default function ObjectDetectTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState('')
  const [mode, setMode] = useState('face')
  const [sensitivity, setSensitivity] = useState('1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [boxes, setBoxes] = useState<Box[]>([])
  const [json, setJson] = useState('')
  const [method, setMethod] = useState('')

  const imageRef = useRef<ImageData | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  const draw = (list: Box[], source: ImageData) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.putImageData(source, 0, 0)
    const lineWidth = Math.max(2, Math.round(Math.max(source.width, source.height) / 400))
    const fontSize = Math.max(12, Math.round(lineWidth * 6))

    list.forEach((box, index) => {
      const color = COLORS[index % COLORS.length]
      ctx.strokeStyle = color
      ctx.lineWidth = lineWidth
      ctx.strokeRect(box.x, box.y, box.w, box.h)
      const label = `${box.label} ${(box.score * 100).toFixed(0)}%`
      ctx.font = `600 ${fontSize}px system-ui, "PingFang SC", sans-serif`
      const textWidth = ctx.measureText(label).width
      const labelY = box.y - fontSize - 8 > 0 ? box.y - fontSize - 8 : box.y + 4
      ctx.fillStyle = color
      ctx.fillRect(box.x, labelY, textWidth + 12, fontSize + 8)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(label, box.x + 6, labelY + fontSize)
    })
  }

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError('')
    setNote('')
    setBoxes([])
    setJson('')
    setBusy(true)
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const bitmap = await createImageBitmap(picked)
      if (bitmap.width * bitmap.height > 30_000_000) throw new Error('图片过大（超过 3000 万像素），请先缩小')
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close?.()
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      imageRef.current = data
      setFile(picked)
      setMeta(`${canvas.width}×${canvas.height} · ${formatFileSize(picked.size)}`)
      draw([], data)
    } catch (err) {
      imageRef.current = null
      setError(err instanceof Error ? err.message : '图片读取失败')
    } finally {
      setBusy(false)
    }
  }

  const run = async () => {
    const source = imageRef.current
    if (!source) {
      setError('请先选择图片')
      return
    }
    setBusy(true)
    setError('')
    setNote('')
    try {
      await new Promise((resolve) => setTimeout(resolve, 16))
      const level = Number(sensitivity)
      const result: Box[] = []
      const notes: string[] = []
      if (mode === 'face' || mode === 'both') {
        const face = await detectFaces(source.data, source.width, source.height, level)
        result.push(...face.boxes)
        if (face.note) notes.push(`人脸：${face.note}`)
        setMethod(face.method)
      }
      if (mode === 'object' || mode === 'both') {
        const obj = detectObjects(source.data, source.width, source.height, level)
        result.push(...obj.boxes)
        if (obj.note) notes.push(`目标：${obj.note}`)
        if (mode === 'object') setMethod(obj.method)
      }
      setBoxes(result)
      setNote(notes.join(' · '))
      setJson(
        JSON.stringify(
          {
            image: { width: source.width, height: source.height, name: file?.name ?? '' },
            mode,
            boxes: result.map((box) => ({
              label: box.label,
              score: Number(box.score.toFixed(3)),
              x: Math.round(box.x),
              y: Math.round(box.y),
              w: Math.round(box.w),
              h: Math.round(box.h),
              xPercent: Number(((box.x / source.width) * 100).toFixed(2)),
              yPercent: Number(((box.y / source.height) * 100).toFixed(2)),
              wPercent: Number(((box.w / source.width) * 100).toFixed(2)),
              hPercent: Number(((box.h / source.height) * 100).toFixed(2)),
            })),
          },
          null,
          2,
        ),
      )
      draw(result, source)
      if (result.length === 0) {
        setError('没有检测到候选框，可以调高灵敏度或换一张图')
      } else {
        toast(`找到 ${result.length} 个候选`, 'success')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '检测失败')
    } finally {
      setBusy(false)
    }
  }

  const downloadImage = async () => {
    const canvas = canvasRef.current
    if (!canvas || !imageRef.current) {
      setError('还没有可导出的图片')
      return
    }
    const blob = await canvasToBlob(canvas, 'image/png')
    if (!blob) {
      setError('导出失败')
      return
    }
    downloadBlob(blob, `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-标注.png`)
    toast('标注图已导出', 'success')
  }

  const downloadJson = () => {
    if (!json) return
    downloadBlob(new Blob([json], { type: 'application/json' }), `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-boxes.json`)
  }

  return (
    <ToolLayout title="人脸 / 目标候选检测" description="不依赖云端和模型权重：先试系统 FaceDetector，回退肤色连通域；目标用颜色显著性找候选区域">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择要检测的图片"
          fileName={file?.name}
          fileMeta={meta || undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
      </Panel>

      <Panel title="检测设置">
        <div className="grid2">
          <Field label="检测类型">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'face', label: '人脸候选' },
                { value: 'object', label: '显著区域（目标候选）' },
                { value: 'both', label: '两者都要' },
              ]}
            />
          </Field>
          <Field label="灵敏度" hint="高了会多检出，但也更容易误检">
            <Select
              value={sensitivity}
              onChange={setSensitivity}
              options={[
                { value: '0', label: '保守' },
                { value: '1', label: '标准' },
                { value: '2', label: '激进' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => void run()} disabled={!imageRef.current || busy}>
            {busy ? '检测中…' : '开始检测'}
          </Button>
          <Button variant="ghost" onClick={() => void downloadImage()} disabled={!imageRef.current}>导出标注图</Button>
          <Button variant="ghost" onClick={downloadJson} disabled={!json}>导出 JSON</Button>
          <Button variant="ghost" onClick={() => json && void copyText(json)} disabled={!json}>复制坐标</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {note && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>{note}{method ? ` · 方式：${method}` : ''}</div>}
      </Panel>

      <Panel title="标注预览" action={<span className="chip">{boxes.length} 个候选</span>}>
        <canvas ref={canvasRef} style={{ display: 'block', width: '100%', maxWidth: 660, height: 'auto', borderRadius: 10, border: '1px solid var(--border)' }} />
        {!imageRef.current && <div className="faint" style={{ fontSize: 13, marginTop: 10 }}>选一张图片后点「开始检测」</div>}
      </Panel>

      {boxes.length > 0 && (
        <Panel title="候选框列表">
          <div className="faint" style={{ fontSize: 12, lineHeight: 1.9 }}>
            {boxes.map((box, index) => (
              <div key={`${box.label}-${index}`}>
                {index + 1}. {box.label} · x {Math.round(box.x)} y {Math.round(box.y)} · {Math.round(box.w)}×{Math.round(box.h)} · 置信 {(box.score * 100).toFixed(0)}%
              </div>
            ))}
          </div>
        </Panel>
      )}

      {json && (
        <Panel title="JSON 结果">
          <ResultBox value={json} rows={10} />
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>人脸优先调用浏览器内置 FaceDetector（部分 Chromium 可用），拿不到就回退到肤色 + 连通域 + 长宽比筛选。</li>
          <li>肤色方案对深色皮肤、侧脸、强逆光的召回明显下降，结果只能当「候选」用。</li>
          <li>目标检测是颜色显著性和边缘密度的分块聚合，只能给出「这里可能有主体」，不做类别判断。</li>
          <li>真实的多类别目标检测需要模型权重（几十 MB），本工具为了零依赖没有内置；需要高精度请用专用 AI 服务。</li>
          <li>导出的百分比坐标可以直接喂给前面的「局部打码」，做自动马赛克。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
