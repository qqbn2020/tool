import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { copyText } from '../../shared/lib/clipboard'
import { decodeBarcode, type DecodeResult } from './barcode'

export default function BarcodeDecodeTool() {
  const [fileName, setFileName] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [result, setResult] = useState<DecodeResult | null>(null)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [maxWidth, setMaxWidth] = useState('1600')
  const [busy, setBusy] = useState(false)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  const loadFile = (file: File) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(file)
    urlRef.current = url
    setFileName(file.name)
    setResult(null)
    setMessage('')
    const image = new Image()
    image.onload = () => setImg(image)
    image.src = url
  }

  const run = async () => {
    if (!img) return
    setBusy(true)
    setMessage('')
    try {
      const limit = Math.max(200, Math.min(4000, Number(maxWidth) || 1600))
      const scale = Math.min(1, limit / img.naturalWidth)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
      await new Promise((resolve) => setTimeout(resolve, 20))
      const decoded = decodeBarcode(data, canvas.width, canvas.height)
      setResult(decoded)
      if (!decoded) setMessage('没识别到条码。试试裁掉多余背景，让条码占画面主体后再识别。')
    } finally {
      setBusy(false)
    }
  }

  const readable = result
    ? result.type === 'EAN-13' && result.value.startsWith('0')
      ? `UPC-A · ${result.value.slice(1)}`
      : `${result.type} · ${result.value}`
    : ''

  return (
    <ToolLayout title="条形码识别" description="读取商品条码与物流条码里的一维码，自动校验校验位，识别过程全在本机完成">
      <Panel title="选择条码图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择包含条码的图片"
          hint="条码越清晰、越水平、占比越大，识别成功率越高"
          fileName={fileName}
          fileMeta={img ? `${img.naturalWidth} × ${img.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="识别设置">
        <Field label="识别分辨率上限（px）" hint="图片很大时先缩到这个宽度再扫描，1600 左右够用">
          <Select
            value={maxWidth}
            onChange={setMaxWidth}
            options={[
              { value: '1000', label: '1000（快）' },
              { value: '1600', label: '1600（推荐）' },
              { value: '2400', label: '2400（更准，慢些）' },
              { value: '4000', label: '4000（原图）' },
            ]}
          />
        </Field>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={run} disabled={!img || busy}>{busy ? '识别中…' : '开始识别'}</Button>
          <Button
            variant="ghost"
            onClick={async () => {
              if (!result) return
              const ok = await copyText(result.value)
              setCopied(ok)
              setTimeout(() => setCopied(false), 1600)
            }}
            disabled={!result}
          >
            {copied ? '已复制' : '复制条码内容'}
          </Button>
        </div>
      </Panel>

      <Panel
        title="识别结果"
        action={
          <span className={`chip ${result ? (result.checksumOk ? 'chip-ok' : 'chip-warn') : ''}`}>
            {result ? (result.checksumOk ? '校验通过' : '校验位不匹配') : '未识别'}
          </span>
        }
      >
        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 1.5 }} className="mono">{result.value}</div>
            <div className="row">
              <span className="chip">类型 {result.type === 'EAN-13' && result.value.startsWith('0') ? 'UPC-A' : result.type}</span>
              <span className="chip">位数 {result.value.length}</span>
              <span className="chip">命中扫描行 {Math.round(result.rowRatio * 100)}%</span>
            </div>
            <div className="faint" style={{ fontSize: 12 }}>{readable}</div>
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>{message || '选图后点「开始识别」'}</div>
        )}
        {img && result && (
          <div style={{ position: 'relative', display: 'inline-block', marginTop: 14, maxWidth: '100%' }}>
            <img src={img.src} alt="原图" style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, display: 'block' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: `${result.rowRatio * 100}%`, height: 2, background: '#ef4444' }} />
          </div>
        )}
      </Panel>

      <Panel title="支持的条码类型">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li><b>EAN-13</b>：国内商品条码（69 开头），13 位数字。</li>
          <li><b>EAN-8</b>：小包装商品条码，8 位数字。</li>
          <li><b>UPC-A</b>：北美商品条码，12 位数字（结果以 0 开头的 EAN-13 即为 UPC-A）。</li>
          <li><b>Code39</b>：仓储、资产标签常用，支持数字与 A-Z 及 - . 空格 $ / + %。</li>
          <li className="muted">Code128（物流面单）多为变长编码且常被弯曲压印，当前版本暂未支持。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
