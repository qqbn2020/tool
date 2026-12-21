import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../lib/icons'
import styles from './FilePicker.module.css'

export interface FilePickerProps {
  /** 选中文件后的回调；multiple 为 false 时数组里只有一个文件 */
  onFiles: (files: File[]) => void
  accept?: string
  multiple?: boolean
  /** 主标题，默认「点击选择文件」 */
  label?: string
  /** 副标题；不传时根据 accept 自动推断 */
  hint?: string
  /** 图标名，取自 shared/lib/icons.ts */
  iconName?: string
  /** 已选文件名（由调用方状态维护） */
  fileName?: string
  /** 已选文件的补充说明，如尺寸、时长、大小 */
  fileMeta?: string
  /** 紧凑样式，适合放在面板标题旁或表单行内 */
  compact?: boolean
  disabled?: boolean
  busy?: boolean
  className?: string
}

const guessHint = (accept = '') => {
  if (accept.includes('image')) return '支持 JPG / PNG / WebP / GIF 等图片，也可直接拖入'
  if (accept.includes('video')) return '支持 MP4 / WebM 等视频，也可直接拖入'
  if (accept.includes('audio')) return '支持 MP3 / WAV 等音频，也可直接拖入'
  if (accept.includes('.enc')) return '支持 .enc 加密文件，也可直接拖入'
  return '点击选择，或把文件拖到这里'
}

/** 全工具统一的文件选择入口：点击 / 拖拽 / 键盘均可，自动展示已选文件 */
export default function FilePicker({
  onFiles,
  accept,
  multiple = false,
  label = '点击选择文件',
  hint,
  iconName = 'upload',
  fileName,
  fileMeta,
  compact = false,
  disabled = false,
  busy = false,
  className = '',
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const inactive = disabled || busy
  const selected = Boolean(fileName)
  const meta = fileMeta || (busy ? '处理中…' : '')

  const emit = (files: FileList | null) => {
    if (inactive || !files || files.length === 0) return
    onFiles(multiple ? Array.from(files) : [files[0]])
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    emit(event.target.files)
    // 允许重复选择同一个文件
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    emit(event.dataTransfer.files)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (inactive) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      inputRef.current?.click()
    }
  }

  return (
    <div className={styles.wrap} data-selected={selected || undefined}>
      <div
        className={[
          styles.picker,
          compact ? styles.compact : '',
          dragging ? styles.dragging : '',
          selected ? styles.selected : '',
          inactive ? styles.inactive : '',
          className,
        ].filter(Boolean).join(' ')}
        role="button"
        tabIndex={inactive ? -1 : 0}
        aria-disabled={inactive}
        aria-label={label}
        onClick={() => !inactive && inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!inactive) setDragging(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          if (!inactive) event.dataTransfer.dropEffect = 'copy'
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={inactive}
          onChange={handleChange}
          className={styles.nativeInput}
          tabIndex={-1}
          aria-hidden="true"
        />

        <span className={styles.icon} aria-hidden="true">
          <FontAwesomeIcon icon={icon(selected ? 'check' : dragging ? 'plus' : iconName)} />
        </span>

        <span className={styles.text}>
          <span className={styles.title}>
            {busy ? '处理中…' : dragging ? '松开鼠标即可载入' : label}
          </span>
          {!compact && <span className={styles.hint}>{hint ?? guessHint(accept)}</span>}
        </span>

        <span className={styles.action}>
          {selected ? '更换' : '浏览'}
          <FontAwesomeIcon icon={icon('arrowRight')} />
        </span>
      </div>

      {fileName && (
        <div className={styles.fileRow}>
          <FontAwesomeIcon icon={icon('file')} className={styles.fileIcon} />
          <span className={styles.fileName} title={fileName}>{fileName}</span>
          {meta && <span className={styles.fileMeta}>{meta}</span>}
        </div>
      )}
    </div>
  )
}
