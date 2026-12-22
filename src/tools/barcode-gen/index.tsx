import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Format = 'CODE128' | 'EAN13' | 'EAN8' | 'UPC' | 'CODE39' | 'ITF14' | 'codabar' | 'MSI'

const FORMATS: { value: Format; label: string; hint: string }[] = [
  { value: 'CODE128', label: 'CODE128（通用，支持字母数字）', hint: '任意可打印 ASCII' },
  { value: 'EAN13', label: 'EAN13（商品条码）', hint: '12 位数字，校验位自动补' },
  { value: 'EAN8', label: 'EAN8（短商品码）', hint: '7 位数字' },
  { value: 'UPC', label: 'UPC-A（北美商品码）', hint: '11 位数字' },
  { value: 'CODE39', label: 'CODE39（工业/仓储）', hint: '大写字母与数字' },
  { value: 'ITF14', label: 'ITF-14（物流箱码）', hint: '13 位数字' },
  { value: 'codabar', label: 'Codabar（血库/图书馆）', hint: '数字与少量符号' },
  { value: 'MSI', label: 'MSI（库存）', hint: '纯数字' },
]

export default function BarcodeGenTool() {
  const [format, setFormat] = useState<Format>('CODE128')
  const [value, setValue] = useState('TOOLHUB-2026')
  const [width, setWidth] = useState('2')
  const [height, setHeight] = useState('80')
  const [showText, setShowText] = useState(true)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    const draw = async () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!value.trim()) { setError(''); return }
      try {
        const mod: any = await import('jsbarcode')
        const JsBarcode = mod.default ?? mod
        if (cancelled) return
        JsBarcode(canvas, value, {
          format,
          width: Math.max(1, Number(width) || 2),
          height: Math.max(20, Number(height) || 80),
          displayValue: showText,
          margin: 12,
          fontSize: 16,
          background: '#ffffff',
          lineColor: '#111111',
        })
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : '该内容不符合所选条码格式')
      }
    }
    void draw()
    return () => { cancelled = true }
  }, [format, value, width, height, showText])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) { toast('导出失败', 'error'); return }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `barcode-${format}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast('已下载 PNG', 'success')
    }, 'image/png')
  }

  const current = FORMATS.find((f) => f.value === format)!

  return (
    <ToolLayout description="在本地用 JsBarcode 生成常见一维条码，导出白底黑条的 PNG，适合商品标签与仓储贴纸">
      <Panel title="条码内容">
        <div className="grid2">
          <Field label="条码格式">
            <Select value={format} onChange={(v) => setFormat(v as Format)} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} ariaLabel="条码格式" />
          </Field>
          <Field label="内容" hint={current.hint}>
            <Input value={value} onChange={setValue} placeholder="输入条码内容" />
          </Field>
          <Field label="条宽倍数">
            <Input type="number" value={width} onChange={setWidth} min={1} max={6} />
          </Field>
          <Field label="高度（px）">
            <Input type="number" value={height} onChange={setHeight} min={20} max={300} />
          </Field>
        </div>
        <label className="row" style={{ gap: 8, alignItems: 'center', marginTop: 12 }}>
          <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} />
          <span className="faint">在条码下方显示文字</span>
        </label>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="预览" action={<Button onClick={download} disabled={!value.trim() || !!error}>下载 PNG</Button>}>
        <div style={{ padding: 16, background: '#fff', borderRadius: 'var(--radius-sm)', textAlign: 'center', overflowX: 'auto' }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          EAN13 / UPC 只有满足位数才会生成，校验位由库自动计算；内容与格式不匹配时会直接提示错误原因。
        </p>
      </Panel>
    </ToolLayout>
  )
}
