import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

interface Result {
  data: string
  format: string
}


export default function QrDecodeTool() {
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const decode = async (file: File) => {
    setBusy(true)
    setError('')
    setResults([])
    setFileName(file.name)
    setFileSize(file.size)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('无法创建画布上下文')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const { default: jsQR } = await import('jsqr')
      const found: Result[] = []
      // 整图识别
      const first = jsQR(imageData.data, imageData.width, imageData.height)
      if (first?.data) found.push({ data: first.data, format: '二维码' })
      // 若整图未识别，尝试灰度放大重试（提高小码识别率）
      if (found.length === 0 && (canvas.width < 600 || canvas.height < 600)) {
        const scale = Math.min(4, 1200 / Math.max(canvas.width, canvas.height))
        const big = document.createElement('canvas')
        big.width = Math.round(canvas.width * scale)
        big.height = Math.round(canvas.height * scale)
        const bctx = big.getContext('2d')
        if (bctx) {
          bctx.imageSmoothingEnabled = false
          bctx.drawImage(canvas, 0, 0, big.width, big.height)
          const enlarged = bctx.getImageData(0, 0, big.width, big.height)
          const second = jsQR(enlarged.data, enlarged.width, enlarged.height)
          if (second?.data) found.push({ data: second.data, format: '二维码' })
        }
      }
      setResults(found)
      if (found.length === 0) setError('未识别到二维码，请换一张更清晰、二维码占比较大的图片')
      else toast(`识别成功，共 ${found.length} 个`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '识别失败')
    } finally {
      setBusy(false)
    }
  }

  const text = results.map((r) => r.data).join('\n')

  return (
    <ToolLayout title="二维码识别" description="上传图片识别其中的二维码内容。识别引擎按需加载，图片全程在浏览器本地解析，不会上传到任何服务器">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          onFiles={(files) => { if (files[0]) void decode(files[0]) }}
          fileName={fileName}
          fileMeta={fileSize ? `${(fileSize / 1024).toFixed(1)} KB` : ''}
          label="点击选择含二维码的图片"
          iconName="image"
          busy={busy}
        />
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {results.length > 0 && (
        <Panel title="识别结果" action={<span className="chip">{results.length} 个</span>}>
          <ResultBox value={text} rows={Math.min(results.length * 2 + 1, 10)} />
        </Panel>
      )}
    </ToolLayout>
  )
}
