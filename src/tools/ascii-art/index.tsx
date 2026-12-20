import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import styles from './ascii-art.module.css'
import { useToast } from '../../shared/components/Toast'

interface Source {
  name: string
  url: string
  width: number
  height: number
  image: HTMLImageElement
}

const RAMPS = [
  { value: 'standard', label: '标准', chars: '@%#*+=-:. ' },
  { value: 'block', label: '方块', chars: '█▓▒░ ' },
  { value: 'simple', label: '简洁', chars: '#@. ' },
  { value: 'detail', label: '细腻', chars: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. ' },
]

export default function AsciiArtTool() {
  const [source, setSource] = useState<Source | null>(null)
  const [cols, setCols] = useState(100)
  const [rampKey, setRampKey] = useState('standard')
  const [invert, setInvert] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFile = (file: File) => {
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件（JPG / PNG / WebP）')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setSource((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: file.name, url, width: image.naturalWidth, height: image.naturalHeight, image }
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setError('图片解析失败，请换一张试试')
    }
    image.src = url
  }

  const middle = useMemo(() => {
    if (!source) return ''
    const ramp = RAMPS.find((item) => item.value === rampKey)?.chars ?? RAMPS[0].chars
    const characters = Array.from(ramp)
    const width = Math.max(10, Math.min(240, Math.round(cols)))
    const height = Math.max(1, Math.round(((source.height / source.width) * width) / 2))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return ''
    context.drawImage(source.image, 0, 0, width, height)
    const { data } = context.getImageData(0, 0, width, height)

    const lines: string[] = []
    for (let y = 0; y < height; y++) {
      let line = ''
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4
        const alpha = data[index + 3] / 255
        const luminance =
          (0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]) * alpha + 255 * (1 - alpha)
        const ratio = invert ? luminance / 255 : 1 - luminance / 255
        line += characters[Math.min(characters.length - 1, Math.floor(ratio * characters.length))]
      }
      lines.push(line)
    }
    return lines.join('\n')
  }, [source, cols, rampKey, invert])

  const download = () => {
    const blob = new Blob([middle], { type: 'text/plain;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${source?.name.replace(/\.[^.]+$/, '') ?? 'ascii'}-ascii.txt`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  }

  return (
    <ToolLayout
      title="图片转字符画"
      description="把照片按亮度映射成字符，宽度越大越细腻；适合做终端问候、README 插图或纯文本头像"
    >
      <Panel title="选择图片">
        <div
          className={styles.dropzone}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
          }}
        >
          <span className={styles.dropIcon}>＋</span>
          <span className={styles.dropText}>点击选择图片</span>
          <span className={styles.dropHint}>建议先用主体清晰、背景简单的图片</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) handleFile(file)
            event.target.value = ''
          }}
        />
        {error && <div className={styles.error}>{error}</div>}
      </Panel>

      {source && (
        <>
          <Panel title="参数">
            <div className={styles.form}>
              <Field label={`字符宽度：${cols} 列`} hint={`输出约 ${Math.round(((source.height / source.width) * cols) / 2)} 行`}>
                <Range value={cols} onChange={setCols} min={40} max={200} step={5} ariaLabel="字符宽度" />
              </Field>
              <Field label="字符集">
                <Select value={rampKey} onChange={setRampKey} options={RAMPS} ariaLabel="字符集" />
              </Field>
              <Field label="反相">
                <label className={styles.checkbox}>
                  <input type="checkbox" checked={invert} onChange={(event) => setInvert(event.target.checked)} />
                  深色背景显示（适合暗色终端）
                </label>
              </Field>
            </div>
          </Panel>

          <div className={styles.compare}>
            <Panel title="原图">
              <div className={styles.preview}>
                <img src={source.url} alt="原图" />
              </div>
            </Panel>
            <Panel
              title="字符画预览"
              action={
                <div className="row">
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      if (await copyText(middle)) toast('已复制字符画', 'success')
                      else toast('复制失败', 'error')
                    }}
                  >
                    复制
                  </Button>
                  <Button variant="ghost" onClick={download}>
                    下载 .txt
                  </Button>
                </div>
              }
            >
              <pre className={styles.ascii}>{middle}</pre>
            </Panel>
          </div>
        </>
      )}
    </ToolLayout>
  )
}
