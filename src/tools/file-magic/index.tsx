import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Sig {
  hex: string
  offset: number
  ext: string
  name: string
  mime: string
  note: string
}

const SIGNATURES: Sig[] = [
  { hex: '89504E47', offset: 0, ext: 'png', name: 'PNG 图片', mime: 'image/png', note: '第 1 字节常被误认为 0x89' },
  { hex: 'FFD8FF', offset: 0, ext: 'jpg', name: 'JPEG 图片', mime: 'image/jpeg', note: '以 FFD8 开头，FFD9 结尾' },
  { hex: '47494638', offset: 0, ext: 'gif', name: 'GIF 图片', mime: 'image/gif', note: 'GIF87a / GIF89a' },
  { hex: '52494646', offset: 0, ext: 'webp/wav/avi', name: 'RIFF 容器', mime: 'audio/x-wav 等', note: '需再看第 9–12 字节区分 WEBP / WAVE / AVI ' },
  { hex: '25504446', offset: 0, ext: 'pdf', name: 'PDF 文档', mime: 'application/pdf', note: '%PDF-' },
  { hex: '504B0304', offset: 0, ext: 'zip/docx/xlsx/apk', name: 'ZIP 容器', mime: 'application/zip', note: 'Office 文档与 APK 本质都是 zip' },
  { hex: '1F8B', offset: 0, ext: 'gz', name: 'gzip 压缩包', mime: 'application/gzip', note: '' },
  { hex: '425A68', offset: 0, ext: 'bz2', name: 'bzip2 压缩包', mime: 'application/x-bzip2', note: '' },
  { hex: 'FD377A585A00', offset: 0, ext: 'xz', name: 'xz 压缩包', mime: 'application/x-xz', note: '' },
  { hex: '377ABCAF271C', offset: 0, ext: '7z', name: '7-Zip 压缩包', mime: 'application/x-7z-compressed', note: '' },
  { hex: '52617221', offset: 0, ext: 'rar', name: 'RAR 压缩包', mime: 'application/vnd.rar', note: '' },
  { hex: '000001BA', offset: 0, ext: 'mpg', name: 'MPEG 视频', mime: 'video/mpeg', note: '' },
  { hex: '000001B3', offset: 0, ext: 'mpg', name: 'MPEG-1/2 视频', mime: 'video/mpeg', note: '' },
  { hex: '664C6143', offset: 0, ext: 'flac', name: 'FLAC 音频', mime: 'audio/flac', note: 'fLaC' },
  { hex: '494433', offset: 0, ext: 'mp3', name: 'MP3（带 ID3 标签）', mime: 'audio/mpeg', note: 'ID3' },
  { hex: '4F676753', offset: 0, ext: 'ogg', name: 'OGG 音频', mime: 'audio/ogg', note: 'OggS' },
  { hex: '1A45DFA3', offset: 0, ext: 'mkv/webm', name: 'Matroska 容器', mime: 'video/x-matroska', note: '' },
  { hex: '0000001866747970', offset: 0, ext: 'mp4/mov', name: 'MP4 / MOV', mime: 'video/mp4', note: '第 4–8 字节为 ftyp' },
  { hex: '49492A00', offset: 0, ext: 'tif', name: 'TIFF 图片（小端）', mime: 'image/tiff', note: 'II*' },
  { hex: '4D4D002A', offset: 0, ext: 'tif', name: 'TIFF 图片（大端）', mime: 'image/tiff', note: 'MM*' },
  { hex: '424D', offset: 0, ext: 'bmp', name: 'BMP 图片', mime: 'image/bmp', note: 'BM' },
  { hex: '7F454C46', offset: 0, ext: 'elf', name: 'ELF 可执行文件', mime: 'application/x-executable', note: 'Linux 程序' },
  { hex: '4D5A', offset: 0, ext: 'exe/dll', name: 'Windows PE 可执行文件', mime: 'application/vnd.microsoft.portable-executable', note: 'MZ' },
  { hex: 'CAFEBABE', offset: 0, ext: 'class', name: 'Java Class 文件', mime: 'application/java-vm', note: 'Mach-O 通用二进制也用它' },
  { hex: '25504446', offset: 0, ext: 'pdf', name: 'PDF', mime: 'application/pdf', note: '' },
  { hex: '3C3F786D6C', offset: 0, ext: 'xml', name: 'XML 文档', mime: 'application/xml', note: '<?xml' },
  { hex: '7B', offset: 0, ext: 'json', name: '可能是 JSON', mime: 'application/json', note: '以 { 开头的纯文本' },
  { hex: '4F54544F', offset: 0, ext: 'otf', name: 'OpenType 字体', mime: 'font/otf', note: 'OTTO' },
  { hex: '774F4646', offset: 0, ext: 'woff', name: 'WOFF 字体', mime: 'font/woff', note: 'wOFF' },
  { hex: '774F4632', offset: 0, ext: 'woff2', name: 'WOFF2 字体', mime: 'font/woff2', note: 'wOF2' },
  { hex: '25504446', offset: 0, ext: 'pdf', name: 'PDF 文档', mime: 'application/pdf', note: '' },
  { hex: '00000100', offset: 0, ext: 'ico', name: 'ICO 图标', mime: 'image/x-icon', note: '' },
  { hex: '66490000', offset: 0, ext: '?', name: '未知', mime: '', note: '' },
]

const cleanHex = (s: string) => s.replace(/0x/gi, '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase()

export default function FileMagicTool() {
  const [input, setInput] = useState('89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52')
  const toast = useToast()

  const result = useMemo(() => {
    const hex = cleanHex(input)
    if (!hex) return { ok: false as const, error: '请输入文件开头的十六进制字节' }
    const matches = SIGNATURES.filter(s => hex.startsWith(s.hex))
    const bytes = hex.match(/.{1,2}/g) ?? []
    return { ok: true as const, hex, bytes, matches }
  }, [input])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`输入 ${result.bytes.length} 字节：${result.bytes.join(' ')}`)
    lines.push('')
    if (!result.matches.length) {
      lines.push('未匹配到内置签名表，可能是不常见格式、纯文本，或者这段字节不是文件真正的开头。')
    } else {
      lines.push(`匹配到 ${result.matches.length} 种可能：`)
      for (const m of result.matches) {
        lines.push(`  ${m.name}\t扩展名 .${m.ext}\tMIME ${m.mime}`)
        if (m.note) lines.push(`    备注：${m.note}`)
      }
      const first = result.matches[0]
      if (first.ext === 'zip' || first.ext.includes('/')) {
        lines.push('')
        lines.push('提示：这类是容器格式，需要继续解析内部结构才能确定真实文件类型（如 docx 内含 [Content_Types].xml）。')
      }
    }
    lines.push('')
    lines.push('前 4 字节（十六进制 / ASCII）：')
    result.bytes.slice(0, 8).forEach((b, i) => {
      const code = parseInt(b, 16)
      const ch = code >= 32 && code < 127 ? String.fromCharCode(code) : '·'
      lines.push(`  第 ${i + 1} 字节  ${b}  ${ch}`)
    })
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="文件头魔数识别" description="粘贴文件开头的十六进制字节，识别格式、扩展名与 MIME 类型。">
      <Panel title="字节输入">
        <Field label="十六进制字节" hint="支持 89 50 4E 47、89504E47、0x89 0x50 等写法，至少 4 字节">
          <TextBox value={input} onChange={setInput} rows={5} />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {[
            ['PNG', '89 50 4E 47'],
            ['JPEG', 'FF D8 FF E0'],
            ['PDF', '25 50 44 46 2D'],
            ['ZIP', '50 4B 03 04'],
            ['ELF', '7F 45 4C 46'],
            ['WOFF2', '77 4F 46 32'],
          ].map(([label, hex]) => (
            <Button key={label} variant="ghost" onClick={() => setInput(hex)}>{label}</Button>
          ))}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="识别结果">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              {result.matches.length ? (
                result.matches.map(m => (
                  <span key={`${m.hex}-${m.name}`} className="chip chip-ok">{m.name} · .{m.ext}</span>
                ))
              ) : (
                <span className="chip">未识别</span>
              )}
              <span className="chip mono">{result.bytes.length} 字节</span>
            </div>
          </Panel>

          <Panel title="字节对照">
            <table className="data-table">
              <thead><tr><th>#</th><th>十六进制</th><th>十进制</th><th>ASCII</th></tr></thead>
              <tbody>
                {result.bytes.slice(0, 12).map((b, i) => {
                  const code = parseInt(b, 16)
                  return (
                    <tr key={i}>
                      <td className="mono">{i + 1}</td>
                      <td className="mono">{b}</td>
                      <td className="mono">{code}</td>
                      <td className="mono">{code >= 32 && code < 127 ? String.fromCharCode(code) : '·'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        </>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>签名表覆盖 20 余种常见格式，只看开头字节，不解析内部结构，因此同族格式可能同时命中。</li>
          <li>MP4 与 MOV 的第 5–8 字节都是 ftyp，需要再看 brand（isom、mp42、qt）才能区分。</li>
          <li>docx / xlsx / apk 都是 ZIP 容器，仅凭文件头无法区分，要看压缩包内的目录结构。</li>
          <li>取字节可用十六进制编辑器，或在终端执行 xxd -l 16 文件名。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
