import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Range, Select, Input } from '../components/Controls'
import { useToast } from '../components/Toast'

export interface QrField {
  key: string
  label: string
  def: string
  placeholder?: string
}

export interface QrToolProps {
  description: string
  fields: QrField[]
  /** 把表单字段值转换为二维码编码内容 */
  build: (v: Record<string, string>) => string
  notes?: string
}

/** 通用二维码生成：表单字段 → 编码内容 → Canvas 二维码 → 下载 PNG */
export default function QrTool({ description, fields, build, notes }: QrToolProps) {
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const f of fields) o[f.key] = f.def
    return o
  })
  const [errorCorrection, setErrorCorrection] = useState('M')
  const [size, setSize] = useState(512)
  const [ready, setReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const qrLibRef = useRef<any>(null)
  const toast = useToast()

  useEffect(() => {
    let alive = true
    // 本地打包的 QR 引擎（qrcode），离线也能用；不再依赖运行时 CDN
    import('qrcode')
      .then((mod) => {
        if (!alive) return
        const lib = (mod as { default?: unknown }).default ?? mod
        qrLibRef.current = lib
        setReady(true)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const content = build(raw)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !ready || !qrLibRef.current || !content) return
    qrLibRef.current.toCanvas(canvas, content, {
      width: size,
      margin: 2,
      errorCorrectionLevel: errorCorrection,
      color: { dark: '#000000ff', light: '#ffffffff' },
    }).catch(() => {})
  }, [content, size, errorCorrection, ready])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = 'qrcode.png'
    a.click()
    toast('已下载二维码', 'success')
  }

  return (
    <ToolLayout description={description}>
      <Panel title="内容">
        <div className="grid2">
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              <Input value={raw[f.key]} placeholder={f.placeholder} ariaLabel={f.label}
                onChange={(x) => setRaw((p) => ({ ...p, [f.key]: x }))} />
            </Field>
          ))}
          <Field label="纠错级别">
            <Select value={errorCorrection} onChange={setErrorCorrection} options={[
              { value: 'L', label: 'L（低，容量大）' }, { value: 'M', label: 'M（中）' },
              { value: 'Q', label: 'Q（较高）' }, { value: 'H', label: 'H（高，容错强）' },
            ]} />
          </Field>
          <Field label="图片尺寸">
            <Range value={size} min={128} max={1024} step={64} onChange={setSize} ariaLabel="图片尺寸" />
          </Field>
        </div>
      </Panel>

      <Panel title="二维码" action={<Button onClick={download} disabled={!ready || !content}>下载 PNG</Button>}>
        <div style={{ textAlign: 'center', minHeight: 200 }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
          {!ready && <p className="faint">正在加载二维码引擎…</p>}
          <p className="faint mono" style={{ wordBreak: 'break-all', marginTop: 12 }}>{content || '请填写内容'}</p>
        </div>
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>
    </ToolLayout>
  )
}
