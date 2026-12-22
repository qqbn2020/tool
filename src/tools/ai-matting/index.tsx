import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button } from '../../shared/components/Controls'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { useToast } from '../../shared/components/Toast'

const SIZE = 320
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

let sessionPromise: Promise<any> | null = null

function loadSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      // 只加载纯 WASM 版本（不使用 jsep/webgpu 变体），并让运行时从本站 public/ort/ 取 wasm
      const ort = await import('onnxruntime-web/wasm')
      // wasmPaths 必须是绝对地址：ORT 会以自身模块路径为基准解析相对路径
      ort.env.wasm.wasmPaths = new URL(`${import.meta.env.BASE_URL}ort/`, document.baseURI).href
      ort.env.wasm.numThreads = 1
      const res = await fetch(`${import.meta.env.BASE_URL}u2netp.onnx`)
      if (!res.ok) throw new Error('抠图模型加载失败')
      const buffer = await res.arrayBuffer()
      return ort.InferenceSession.create(buffer, { executionProviders: ['wasm'] })
    })().catch((err) => {
      sessionPromise = null
      throw err
    })
  }
  return sessionPromise
}

export default function AiMattingTool() {
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const toast = useToast()

  const matting = async (file: File) => {
    setFileName(file.name)
    setFileSize(file.size)
    setBusy(true)
    setError('')
    setResultBlob(null)
    setPreviewUrl('')
    try {
      setStatus('加载 AI 模型（首次约 4.4 MB）…')
      const session = await loadSession()
      setStatus('读取图片…')
      const bitmap = await createImageBitmap(file)
      const srcW = bitmap.width
      const srcH = bitmap.height

      // 预处理：缩放到 320x320，归一化，HWC -> CHW
      const src = document.createElement('canvas')
      src.width = srcW
      src.height = srcH
      const sctx = src.getContext('2d')!
      sctx.drawImage(bitmap, 0, 0)
      bitmap.close()

      const resized = document.createElement('canvas')
      resized.width = SIZE
      resized.height = SIZE
      const rctx = resized.getContext('2d')!
      rctx.drawImage(src, 0, 0, SIZE, SIZE)
      const pixels = rctx.getImageData(0, 0, SIZE, SIZE).data

      const ort = await import('onnxruntime-web/wasm')
      const input = new Float32Array(3 * SIZE * SIZE)
      for (let i = 0; i < SIZE * SIZE; i++) {
        for (let c = 0; c < 3; c++) {
          input[c * SIZE * SIZE + i] = (pixels[i * 4 + c] / 255 - MEAN[c]) / STD[c]
        }
      }
      setStatus('AI 推理中…')
      const tensor = new ort.Tensor('float32', input, [1, 3, SIZE, SIZE])
      const results = await session.run({ [session.inputNames[0]]: tensor })
      const mask = results[session.outputNames[0]].data as Float32Array

      // 后处理：把 320x320 的 mask 映射回原图尺寸，写回 alpha 通道
      setStatus('生成透明图片…')
      const out = document.createElement('canvas')
      out.width = srcW
      out.height = srcH
      const octx = out.getContext('2d')!
      octx.drawImage(src, 0, 0)

      const maskCanvas = document.createElement('canvas')
      maskCanvas.width = SIZE
      maskCanvas.height = SIZE
      const mctx = maskCanvas.getContext('2d')!
      const maskData = mctx.createImageData(SIZE, SIZE)
      for (let i = 0; i < SIZE * SIZE; i++) {
        let v = mask[i]
        v = Math.max(0, Math.min(1, v))
        const alpha = Math.round(v * 255)
        maskData.data[i * 4] = 255
        maskData.data[i * 4 + 1] = 255
        maskData.data[i * 4 + 2] = 255
        maskData.data[i * 4 + 3] = alpha
      }
      mctx.putImageData(maskData, 0, 0)

      // 用 mask 缩放绘制到原图，再以 destination-in 合成 alpha
      const alphaLayer = document.createElement('canvas')
      alphaLayer.width = srcW
      alphaLayer.height = srcH
      const actx = alphaLayer.getContext('2d')!
      actx.drawImage(maskCanvas, 0, 0, srcW, srcH)
      octx.globalCompositeOperation = 'destination-in'
      octx.drawImage(alphaLayer, 0, 0)
      octx.globalCompositeOperation = 'source-over'

      const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('生成图片失败')
      setResultBlob(blob)
      setPreviewUrl(URL.createObjectURL(blob))
      setStatus('')
      toast('抠图完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '抠图失败，请重试')
      setStatus('')
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!resultBlob) return
    const name = fileName.replace(/\.[^.]+$/, '') + '-nobg.png'
    downloadBlob(resultBlob, name)
  }

  return (
    <ToolLayout title="AI 抠图" description="用浏览器内运行的 AI 模型（U2Net）去除图片背景，导出透明 PNG。模型与推理引擎都由本站提供，首次使用需下载约 19 MB 资源（之后会缓存），全程离线可用；图片始终在本地处理，不上传服务器">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          onFiles={(files) => { if (files[0]) void matting(files[0]) }}
          fileName={fileName}
          fileMeta={fileSize ? formatFileSize(fileSize) : ''}
          label="点击选择要抠图的图片"
          iconName="image"
          busy={busy}
        />
        {busy && <p className="faint" style={{ marginTop: 10 }}>{status}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {previewUrl && (
        <Panel title="抠图结果" action={<Button onClick={download}>下载透明 PNG</Button>}>
          <div style={{
            backgroundImage: 'linear-gradient(45deg, var(--surface-2) 25%, transparent 25%), linear-gradient(-45deg, var(--surface-2) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--surface-2) 75%), linear-gradient(-45deg, transparent 75%, var(--surface-2) 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 16,
            display: 'flex', justifyContent: 'center',
          }}>
            <img src={previewUrl} alt="抠图结果预览" style={{ maxWidth: '100%', maxHeight: 480, objectFit: 'contain' }} />
          </div>
        </Panel>
      )}

      <Panel title="关于模型与隐私">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          使用 U2Net 轻量模型（u2netp，来自开源项目{' '}
          <a href="https://github.com/danielgatis/rembg" target="_blank" rel="noreferrer">rembg</a>
          {' '}，MIT 许可），模型文件托管在本站（{' '}
          <a href={`${import.meta.env.BASE_URL}u2netp-LICENSE.txt`} target="_blank" rel="noreferrer">许可声明</a>
          {' '}）。推理引擎（onnxruntime-web）的 WASM 文件同样托管在本站，两者都只在首次使用时下载、之后由浏览器缓存，因此断网也能继续用。推理全程在浏览器本地完成，图片不会上传到任何服务器。适合主体清晰的照片，复杂发丝与半透明物体的边缘效果有限。
        </p>
      </Panel>
    </ToolLayout>
  )
}
