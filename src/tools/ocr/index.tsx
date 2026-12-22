import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, ResultBox, Select } from '../../shared/components/Controls'
import { formatFileSize } from '../../shared/lib/file-size'
import { useToast } from '../../shared/components/Toast'

type Lang = 'chi_sim+eng' | 'eng' | 'chi_sim'

const LANG_LABELS: Record<Lang, string> = {
  'chi_sim+eng': '中文 + 英文',
  chi_sim: '仅中文',
  eng: '仅英文',
}

const STATUS_LABELS: Record<string, string> = {
  'loading tesseract core': '加载识别引擎',
  'initializing tesseract': '初始化引擎',
  'loading language traineddata': '下载语言包',
  'initializing api': '初始化识别 API',
  'recognizing text': '正在识别文字',
}

export default function OcrTool() {
  const [lang, setLang] = useState<Lang>('chi_sim+eng')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const toast = useToast()

  const recognize = async (file: File) => {
    setFileName(file.name)
    setFileSize(file.size)
    setBusy(true)
    setError('')
    setResult('')
    setStatus('准备中…')
    setProgress(0)
    let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null
    try {
      const { createWorker } = await import('tesseract.js')
      setStatus('启动识别引擎…')
      // 识别引擎的 worker 与 wasm core 由本站托管（public/tesseract/），只有语言包需要联网下载
      const base = new URL(`${import.meta.env.BASE_URL}tesseract/`, document.baseURI).href
      worker = await createWorker(lang, 1, {
        workerPath: `${base}worker.min.js`,
        corePath: base,
        // 语言包走官方 tessdata 源（jsDelivr 镜像在国内经常下不动大文件）
        langPath: 'https://tessdata.projectnaptha.com/4.0.0',
        gzip: true,
        logger: (m) => {
          if (m.status) {
            setStatus(STATUS_LABELS[m.status] ?? m.status)
            setProgress(Math.round((m.progress || 0) * 100))
          }
        },
      })
      const ret = await worker.recognize(file)
      setResult(ret.data.text.trim())
      setStatus('')
      toast('识别完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '识别失败，请检查网络后重试')
      setStatus('')
    } finally {
      if (worker) await worker.terminate()
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="图片文字识别（OCR）" description="识别图片里的中文与英文文字并一键复制。识别引擎由本站托管，首次使用只需下载语言包（中文约几十 MB，之后浏览器缓存）；图片始终在本地处理，不上传服务器">
      <Panel title="选择图片">
        <div className="row" style={{ gap: 12, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Select
            value={lang}
            onChange={(v) => setLang(v as Lang)}
            options={(Object.keys(LANG_LABELS) as Lang[]).map((key) => ({ value: key, label: LANG_LABELS[key] }))}
            ariaLabel="识别语言"
          />
        </div>
        <FilePicker
          accept="image/*"
          onFiles={(files) => { if (files[0]) void recognize(files[0]) }}
          fileName={fileName}
          fileMeta={fileSize ? formatFileSize(fileSize) : ''}
          label="点击选择要识别的图片"
          iconName="image"
          busy={busy}
        />
        {busy && (
          <div style={{ marginTop: 12 }}>
            <div className="faint" style={{ fontSize: 13, marginBottom: 6 }}>{status} · {progress}%</div>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--surface-2)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent)', transition: 'width 0.2s' }} />
            </div>
          </div>
        )}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="识别结果" action={result ? <Button variant="ghost" onClick={() => setResult('')}>清空</Button> : undefined}>
        <ResultBox value={result} rows={12} placeholder="识别出的文字会显示在这里…" />
      </Panel>

      <Panel title="关于联网与隐私">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          识别引擎基于开源项目 tesseract.js（Apache-2.0），引擎与 WASM 由本站托管，只有所选语言包需从官方数据源下载（首次识别后由浏览器缓存）；图片识别全程在浏览器本地完成，不会上传到任何服务器。中文识别准确率受图片清晰度、字体与排版影响，复杂版面建议先裁剪。
        </p>
      </Panel>
    </ToolLayout>
  )
}
