import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './mime.module.css'

interface MimeItem {
  ext: string
  mime: string
  note: string
}

const DATA: MimeItem[] = [
  { ext: 'html htm', mime: 'text/html', note: '网页，浏览器默认按 HTML 渲染' },
  { ext: 'css', mime: 'text/css', note: '样式表' },
  { ext: 'js mjs', mime: 'text/javascript', note: 'JavaScript，现代标准不再用 application/javascript' },
  { ext: 'json', mime: 'application/json', note: 'JSON 数据' },
  { ext: 'xml', mime: 'application/xml', note: 'XML 文档' },
  { ext: 'txt', mime: 'text/plain', note: '纯文本' },
  { ext: 'csv', mime: 'text/csv', note: '逗号分隔表格' },
  { ext: 'md', mime: 'text/markdown', note: 'Markdown' },
  { ext: 'pdf', mime: 'application/pdf', note: 'PDF 文档' },
  { ext: 'doc', mime: 'application/msword', note: 'Word 97-2003' },
  { ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', note: 'Word 2007+' },
  { ext: 'xls', mime: 'application/vnd.ms-excel', note: 'Excel 97-2003' },
  { ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', note: 'Excel 2007+' },
  { ext: 'ppt', mime: 'application/vnd.ms-powerpoint', note: 'PowerPoint 97-2003' },
  { ext: 'pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', note: 'PowerPoint 2007+' },
  { ext: 'png', mime: 'image/png', note: 'PNG 位图，支持透明' },
  { ext: 'jpg jpeg', mime: 'image/jpeg', note: 'JPEG 位图' },
  { ext: 'gif', mime: 'image/gif', note: 'GIF，支持动图' },
  { ext: 'webp', mime: 'image/webp', note: 'WebP 位图' },
  { ext: 'avif', mime: 'image/avif', note: 'AVIF 位图' },
  { ext: 'svg', mime: 'image/svg+xml', note: '矢量图，注意 XSS 风险' },
  { ext: 'ico', mime: 'image/x-icon', note: '网站图标' },
  { ext: 'bmp', mime: 'image/bmp', note: 'BMP 位图' },
  { ext: 'mp3', mime: 'audio/mpeg', note: 'MP3 音频' },
  { ext: 'wav', mime: 'audio/wav', note: 'WAV 音频' },
  { ext: 'ogg', mime: 'audio/ogg', note: 'Ogg 音频' },
  { ext: 'm4a', mime: 'audio/mp4', note: 'AAC 音频容器' },
  { ext: 'mp4', mime: 'video/mp4', note: 'MP4 视频' },
  { ext: 'webm', mime: 'video/webm', note: 'WebM 视频' },
  { ext: 'mov', mime: 'video/quicktime', note: 'QuickTime 视频' },
  { ext: 'm3u8', mime: 'application/vnd.apple.mpegurl', note: 'HLS 播放列表' },
  { ext: 'ts', mime: 'video/mp2t', note: 'HLS 分片（注意与 TypeScript 区分）' },
  { ext: 'zip', mime: 'application/zip', note: 'ZIP 压缩包' },
  { ext: 'rar', mime: 'application/vnd.rar', note: 'RAR 压缩包' },
  { ext: '7z', mime: 'application/x-7z-compressed', note: '7z 压缩包' },
  { ext: 'gz', mime: 'application/gzip', note: 'gzip 压缩' },
  { ext: 'tar', mime: 'application/x-tar', note: 'tar 归档' },
  { ext: 'woff', mime: 'font/woff', note: 'WOFF 字体' },
  { ext: 'woff2', mime: 'font/woff2', note: 'WOFF2 字体' },
  { ext: 'ttf', mime: 'font/ttf', note: 'TrueType 字体' },
  { ext: 'otf', mime: 'font/otf', note: 'OpenType 字体' },
  { ext: 'wasm', mime: 'application/wasm', note: 'WebAssembly 模块' },
  { ext: 'apk', mime: 'application/vnd.android.package-archive', note: 'Android 安装包' },
  { ext: 'epub', mime: 'application/epub+zip', note: 'EPUB 电子书' },
  { ext: 'yaml yml', mime: 'application/yaml', note: 'YAML 配置' },
  { ext: 'rtf', mime: 'application/rtf', note: 'RTF 文档' },
  { ext: 'ics', mime: 'text/calendar', note: 'iCalendar 日程' },
  { ext: 'vcf', mime: 'text/vcard', note: '联系人名片' },
  { ext: 'form', mime: 'application/x-www-form-urlencoded', note: '表单编码（非扩展名，常见请求类型）' },
  { ext: 'multipart', mime: 'multipart/form-data', note: '文件上传请求类型' },
]

export default function MimeTool() {
  const [query, setQuery] = useState('docx')
  const toast = useToast()

  const keyword = query.trim().toLowerCase().replace(/^\./, '')
  const result = useMemo(() => {
    if (!keyword) return null
    return (
      DATA.find((item) => item.ext.split(' ').includes(keyword)) ??
      DATA.find((item) => item.mime.toLowerCase() === keyword) ??
      DATA.find((item) => item.mime.toLowerCase().includes(keyword)) ??
      null
    )
  }, [keyword])

  const list = useMemo(() => {
    if (!keyword) return DATA
    return DATA.filter(
      (item) =>
        item.ext.includes(keyword) ||
        item.mime.toLowerCase().includes(keyword) ||
        item.note.includes(keyword),
    )
  }, [keyword])

  return (
    <ToolLayout
      title="MIME 类型速查"
      description="输入扩展名（如 docx）或 MIME（如 image/webp）快速查对照，覆盖 50 种常见类型"
    >
      <Panel title="查询">
        <Input value={query} onChange={setQuery} placeholder="docx / .mp4 / image/png" ariaLabel="查询 MIME 类型" />
        <div className={styles.resultWrap}>
          {result ? (
            <div className={styles.card}>
              <div className={styles.cardMime}>{result.mime}</div>
              <div className={styles.cardMeta}>
                <span className="chip">.{result.ext.split(' ')[0]}</span>
                <span className="faint">{result.note}</span>
              </div>
              <Button
                onClick={async () => {
                  if (await copyText(result.mime)) toast('已复制 MIME', 'success')
                  else toast('复制失败', 'error')
                }}
              >
                复制 MIME
              </Button>
            </div>
          ) : (
            <div className="faint">{keyword ? '没有精确匹配，看看下面的列表' : '输入扩展名或 MIME 开始查询'}</div>
          )}
        </div>
      </Panel>

      <Panel title={`完整对照表（${list.length}）`}>
        <div className={styles.tableWrap}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>扩展名</th>
                <th>MIME</th>
                <th style={{ width: 220 }}>说明</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.mime + item.ext}>
                  <td className="mono">.{item.ext.split(' ').join(' / .')}</td>
                  <td className={styles.mime}>{item.mime}</td>
                  <td className={styles.note}>{item.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <div className="faint">没有匹配项</div>}
      </Panel>
    </ToolLayout>
  )
}
