import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, ResultBox, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

interface Item { name: string; status: 'pending' | 'running' | 'done' | 'error'; text: string; size: number }

const LANGS = [
  { value: 'chi_sim+eng', label: '中文简体 + 英文' },
  { value: 'chi_sim', label: '仅中文简体' },
  { value: 'eng', label: '仅英文' },
  { value: 'chi_tra+eng', label: '中文繁体 + 英文' },
]

const STATUS_LABELS: Record<string, string> = {
  'loading tesseract core': '加载引擎',
  'initializing tesseract': '初始化',
  'loading language traineddata': '下载语言包',
  'initializing api': '准备识别',
  'recognizing text': '识别中',
}

export default function OcrBatchTool() {
  const [files, setFiles] = useState<File[]>([])
  const [lang, setLang] = useState('chi_sim+eng')
  const [items, setItems] = useState<Item[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const workerRef = useRef<any>(null)
  const toast = useToast()

  const pick = (list: File[]) => {
    setFiles(list)
    setItems(list.map((f) => ({ name: f.name, status: 'pending', text: '', size: f.size })))
  }

  const ensureWorker = async () => {
    if (workerRef.current) return workerRef.current
    const { createWorker } = await import('tesseract.js')
    const base = new URL(`${import.meta.env.BASE_URL}tesseract/`, document.baseURI).href
    const worker = await createWorker(lang, 1, {
      workerPath: `${base}worker.min.js`,
      corePath: base,
      langPath: 'https://tessdata.projectnaptha.com/4.0.0',
      gzip: true,
      logger: (m: { status?: string; progress?: number }) => {
        if (m.status) {
          setStatus(STATUS_LABELS[m.status] ?? m.status)
          setProgress(Math.round((m.progress || 0) * 100))
        }
      },
    })
    workerRef.current = worker
    return worker
  }

  const run = async () => {
    if (!files.length) return
    setBusy(true)
    try {
      const worker = await ensureWorker()
      const out: Item[] = files.map((f) => ({ name: f.name, status: 'pending', text: '', size: f.size }))
      setItems([...out])
      for (let i = 0; i < files.length; i++) {
        out[i].status = 'running'
        setItems([...out])
        setStatus(`第 ${i + 1} / ${files.length} 张`)
        try {
          const ret = await worker.recognize(files[i])
          out[i].text = (ret.data.text || '').trim()
          out[i].status = 'done'
        } catch (err) {
          out[i].status = 'error'
          out[i].text = err instanceof Error ? err.message : String(err)
        }
        setItems([...out])
      }
      setStatus('')
      toast(`完成 ${files.length} 张识别`, 'success')
    } catch (err) {
      toast('识别引擎启动失败：' + (err instanceof Error ? err.message : String(err)), 'error')
    } finally {
      setBusy(false)
    }
  }

  const downloadAllTxt = () => {
    const text = items.map((it) => `===== ${it.name} =====\n${it.text || '（无文字）'}`).join('\n\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ocr-result.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 TXT', 'success')
  }

  const downloadZip = async () => {
    const { zipSync } = await import('fflate')
    const enc = new TextEncoder()
    const entries: Record<string, Uint8Array> = {}
    items.forEach((it, i) => {
      entries[`${String(i + 1).padStart(2, '0')}-${it.name.replace(/\.[^.]+$/, '')}.txt`] = enc.encode(it.text)
    })
    const zip = zipSync(entries, { level: 6 })
    const blob = new Blob([zip as unknown as BlobPart], { type: 'application/zip' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ocr-result.zip'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 ZIP', 'success')
  }

  const doneCount = items.filter((i) => i.status === 'done').length

  return (
    <ToolLayout description="批量选图，一次排队识别多张，每张结果单独保存，可整体导出 TXT 或分文件的 ZIP">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          multiple
          iconName="search"
          label="选择多张图片"
          hint="支持 PNG / JPG / WebP，扫描件、截图都可以"
          fileName={files.length ? `${files.length} 张已选` : undefined}
          fileMeta={files.length ? formatFileSize(files.reduce((n, f) => n + f.size, 0)) : undefined}
          onFiles={pick}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="识别语言" hint="语言包首次使用需联网下载，之后浏览器会缓存">
            <Select value={lang} onChange={(v) => { setLang(v); workerRef.current = null }} options={LANGS} ariaLabel="识别语言" />
          </Field>
          <Field label="操作">
            <div className="row" style={{ gap: 8 }}>
              <Button onClick={() => void run()} disabled={!files.length || busy}>{busy ? '识别中…' : '开始批量识别'}</Button>
              {doneCount > 0 && <Button variant="ghost" onClick={downloadAllTxt}>合并 TXT</Button>}
              {doneCount > 0 && <Button variant="ghost" onClick={() => void downloadZip()}>分文件 ZIP</Button>}
            </div>
          </Field>
        </div>
        {(busy || status) && (
          <p className="faint" style={{ marginTop: 10 }}>
            {status}{progress > 0 && busy ? ` · ${progress}%` : ''}
          </p>
        )}
      </Panel>

      {items.length > 0 && (
        <Panel title="识别结果" action={<span className="chip">{doneCount} / {items.length} 已完成</span>}>
          {items.map((it, idx) => (
            <div key={it.name + idx} style={{ marginTop: idx === 0 ? 0 : 14, padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)' }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ wordBreak: 'break-all' }}>{it.name}</strong>
                <span className="chip">
                  {it.status === 'pending' ? '排队中' : it.status === 'running' ? '识别中' : it.status === 'error' ? '失败' : `${it.text.length} 字符`}
                </span>
              </div>
              {it.status === 'done' && (
                <div style={{ marginTop: 8 }}>
                  <ResultBox value={it.text || '（未识别到文字）'} rows={Math.min(6, (it.text.match(/\n/g)?.length ?? 0) + 2)} />
                </div>
              )}
              {it.status === 'error' && <p className="faint" style={{ color: 'var(--danger)', marginTop: 8 }}>{it.text}</p>}
            </div>
          ))}
        </Panel>
      )}

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          识别引擎与 wasm 由本站托管，只有语言包首次会从 tessdata 拉取；图片不离开浏览器。
          扫描件分辨率高、文字清晰时效果最好，倾斜或低分辨率的图建议先裁剪校正。
        </p>
      </Panel>
    </ToolLayout>
  )
}
