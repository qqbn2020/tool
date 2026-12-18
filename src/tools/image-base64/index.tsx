import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../../shared/lib/icons'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './image.module.css'

export default function ImageBase64Tool() {
  const [dataUrl, setDataUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  const loadFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setDataUrl(String(reader.result))
      setFileName(file.name)
      setFileSize(file.size)
      toast('转换完成', 'success')
    }
    reader.onerror = () => toast('读取失败', 'error')
    reader.readAsDataURL(file)
  }

  const fromBase64 = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) { setDataUrl(''); return }
    if (trimmed.startsWith('data:image/')) {
      setDataUrl(trimmed)
      setFileName('从 Base64 还原')
      setFileSize(0)
    } else {
      setFileName('从 Base64 还原')
      setFileSize(0)
      setDataUrl(`data:image/png;base64,${trimmed}`)
    }
  }

  const sizeText = fileSize >= 1024 * 1024
    ? `${(fileSize / 1024 / 1024).toFixed(2)} MB`
    : fileSize ? `${(fileSize / 1024).toFixed(1)} KB` : ''

  return (
    <ToolLayout title="图片转 Base64" description="图片与 Data URL 互转，全部在本地浏览器完成，不上传服务器">
      <Panel
        title="选择图片"
        action={
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            选择文件
          </Button>
        }
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) loadFile(file)
            e.target.value = ''
          }}
        />
        <div
          className={styles.drop}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files?.[0]
            if (file) loadFile(file)
          }}
          onClick={() => fileRef.current?.click()}
        >
          {dataUrl ? (
            <img src={dataUrl} alt="预览" className={styles.image} />
          ) : (
            <div className={styles.hint}>
              <div className={styles.bigIcon}><FontAwesomeIcon icon={icon('image')} /></div>
              <p>点击选择或拖拽图片到此处</p>
              <p className="muted">支持 PNG / JPG / GIF / WebP 等</p>
            </div>
          )}
        </div>
        {fileName && (
          <div className={styles.meta}>
            文件：<span className="mono">{fileName}</span>
            {sizeText && <span className="muted"> · {sizeText}</span>}
            <span className="muted"> · Base64 约 {(dataUrl.length / 1024).toFixed(1)} KB</span>
          </div>
        )}
      </Panel>

      <Panel
        title="Base64 / Data URL"
        action={
          <Button
            disabled={!dataUrl}
            onClick={async () => {
              if (await copyText(dataUrl)) toast('Data URL 已复制', 'success')
            }}
          >
            复制 Data URL
          </Button>
        }
      >
        <TextBox
          value={dataUrl}
          onChange={fromBase64}
          placeholder="上传图片后显示 Data URL；也可粘贴 Base64 / Data URL 进行还原预览…"
          rows={6}
        />
      </Panel>
    </ToolLayout>
  )
}
