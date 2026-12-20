import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './charset.module.css'

type Mode = 'encode' | 'decode'

/** GBK 反向表：字符 → 字节。首次使用时通过 TextDecoder 构建，纯浏览器实现、不引入字库 */
let gbkTable: Map<string, number[]> | null = null

function buildGbkTable(): Map<string, number[]> {
  if (gbkTable) return gbkTable
  const table = new Map<string, number[]>()
  const decoder = new TextDecoder('gbk', { fatal: false })
  for (let high = 0x81; high <= 0xfe; high++) {
    for (let low = 0x40; low <= 0xfe; low++) {
      if (low === 0x7f) continue
      const char = decoder.decode(new Uint8Array([high, low]))
      if (char.length === 1 && char !== '\ufffd' && !table.has(char)) {
        table.set(char, [high, low])
      }
    }
  }
  for (let code = 0x20; code <= 0x7e; code++) {
    table.set(String.fromCharCode(code), [code])
  }
  table.set('\n', [0x0a])
  table.set('\r', [0x0d])
  table.set('\t', [0x09])
  gbkTable = table
  return table
}

interface EncodeResult {
  bytes: number[]
  missing: string[]
}

function encodeGbk(text: string): EncodeResult {
  const table = buildGbkTable()
  const bytes: number[] = []
  const missing: string[] = []
  for (const char of text) {
    const mapped = table.get(char)
    if (mapped) {
      bytes.push(...mapped)
    } else {
      if (!missing.includes(char)) missing.push(char)
      bytes.push(0x3f)
    }
  }
  return { bytes, missing }
}

function toHex(bytes: number[]): string {
  return bytes.map((byte) => byte.toString(16).padStart(2, '0').toUpperCase()).join(' ')
}

function toPercent(bytes: number[]): string {
  return bytes.map((byte) => `%${byte.toString(16).padStart(2, '0').toUpperCase()}`).join('')
}

function parseBytes(text: string): number[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  if (trimmed.includes('%')) {
    const matches = trimmed.match(/%[0-9a-fA-F]{2}/g)
    if (!matches) throw new Error('百分号编码格式不正确，应形如 %D6%D0%CE%C4')
    return matches.map((item) => Number.parseInt(item.slice(1), 16))
  }
  const hex = trimmed
    .replace(/0x/gi, '')
    .replace(/\\x/gi, '')
    .replace(/[\s,;:]/g, '')
  if (!/^[0-9a-fA-F]*$/.test(hex)) throw new Error('十六进制内容含非法字符')
  if (hex.length % 2 !== 0) throw new Error('十六进制长度不是偶数，无法按字节解析')
  const bytes: number[] = []
  for (let index = 0; index < hex.length; index += 2) {
    bytes.push(Number.parseInt(hex.slice(index, index + 2), 16))
  }
  return bytes
}

function decodeWith(bytes: number[], label: string): { text: string; error: string } {
  try {
    return { text: new TextDecoder(label, { fatal: false }).decode(new Uint8Array(bytes)), error: '' }
  } catch (err) {
    return { text: '', error: err instanceof Error ? err.message : '当前浏览器不支持该编码' }
  }
}

export default function CharsetTool() {
  const [mode, setMode] = useState<Mode>('encode')
  const [text, setText] = useState('中文测试')
  const [hexInput, setHexInput] = useState('%D6%D0%CE%C4%B2%E2%CA%D4')
  const toast = useToast()

  const encoded = useMemo(() => {
    if (!text) return null
    try {
      const { bytes, missing } = encodeGbk(text)
      const utf8 = Array.from(new TextEncoder().encode(text))
      return { gbkHex: toHex(bytes), gbkPercent: toPercent(bytes), utf8Hex: toHex(utf8), missing, size: bytes.length }
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'GBK 编码失败' }
    }
  }, [text])

  const decoded = useMemo(() => {
    if (!hexInput.trim()) return null
    try {
      const bytes = parseBytes(hexInput)
      const gbk = decodeWith(bytes, 'gbk')
      const utf8 = decodeWith(bytes, 'utf-8')
      return { bytes, gbk, utf8 }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [hexInput])

  return (
    <ToolLayout
      title="GBK / UTF-8 编码转换"
      description="解决老系统、老站点乱码：把中文转成 GBK 十六进制或百分号编码，也能把抓到的乱码字节还原，并与 UTF-8 字节对照"
    >
      <Panel title="转换方向">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: '文本 → GBK 字节' },
            { value: 'decode', label: '字节 → 文本' },
          ]}
        />
      </Panel>

      {mode === 'encode' && (
        <>
          <Panel title="输入文本">
            <TextBox value={text} onChange={setText} rows={5} placeholder="粘贴需要转换的中文内容" />
          </Panel>

          {encoded && 'error' in encoded && <div className={styles.error}>✗ {encoded.error}</div>}

          {encoded && !('error' in encoded) && (
            <Panel
              title="转换结果"
              action={
                <div className="row">
                  <span className="chip">GBK 占 {encoded.size} 字节</span>
                  {encoded.missing.length > 0 && (
                    <span className="chip chip-warn">GBK 不支持：{encoded.missing.join(' ')}</span>
                  )}
                </div>
              }
            >
              <div className={styles.block}>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>GBK 十六进制</span>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      if (await copyText(encoded.gbkHex)) toast('已复制 GBK 十六进制', 'success')
                      else toast('复制失败', 'error')
                    }}
                  >
                    复制
                  </Button>
                </div>
                <ResultBox value={encoded.gbkHex} rows={2} placeholder="GBK 十六进制" />
              </div>

              <div className={styles.block}>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>GBK 百分号编码（URL 场景）</span>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      if (await copyText(encoded.gbkPercent)) toast('已复制百分号编码', 'success')
                      else toast('复制失败', 'error')
                    }}
                  >
                    复制
                  </Button>
                </div>
                <ResultBox value={encoded.gbkPercent} rows={2} placeholder="%D6%D0%CE%C4" />
              </div>

              <div className={styles.block}>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>UTF-8 十六进制（对照，可用于判断乱码成因）</span>
                </div>
                <ResultBox value={encoded.utf8Hex} rows={2} placeholder="E4B8AD E69687" />
              </div>
            </Panel>
          )}
        </>
      )}

      {mode === 'decode' && (
        <>
          <Panel title="输入字节">
            <TextBox
              value={hexInput}
              onChange={setHexInput}
              rows={5}
              placeholder="支持 %D6%D0、D6 D0 CE C4、0xD6、\\xD6 等写法"
            />
          </Panel>

          {decoded && 'error' in decoded && <div className={styles.error}>✗ {decoded.error}</div>}

          {decoded && !('error' in decoded) && (
            <Panel title="解码结果" action={<span className="chip">共 {decoded.bytes.length} 字节</span>}>
              <div className={styles.block}>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>按 GBK 解码</span>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      if (await copyText(decoded.gbk.text)) toast('已复制 GBK 解码结果', 'success')
                      else toast('复制失败', 'error')
                    }}
                  >
                    复制
                  </Button>
                </div>
                <ResultBox value={decoded.gbk.text} rows={4} placeholder="GBK 解码结果" />
              </div>

              <div className={styles.block}>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>按 UTF-8 解码（对照）</span>
                </div>
                <ResultBox value={decoded.utf8.text} rows={4} placeholder="UTF-8 解码结果" />
              </div>

              <p className={styles.note}>
                若按 GBK 得到正常中文、按 UTF-8 得到 � 乱码，说明源数据是 GBK 编码；
                反之则说明源数据是 UTF-8，只是被当成 GBK 显示了。
              </p>
            </Panel>
          )}
        </>
      )}
    </ToolLayout>
  )
}
