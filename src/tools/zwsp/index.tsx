import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './zwsp.module.css'

type Mode = 'hide' | 'extract' | 'clean'

const ZERO = '\u200b' // 0
const ONE = '\u200c' // 1
const MARK = '\u2060' // 起止标记（word joiner）
const SUSPICIOUS = ['\u200b', '\u200c', '\u200d', '\u2060', '\u2061', '\u2062', '\u2063', '\ufeff']

function toBits(secret: string): string {
  const bytes = new TextEncoder().encode(secret)
  let bits = ''
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0')
  return bits
}

function hide(secret: string): string {
  const bits = toBits(secret)
  return MARK + Array.from(bits, (bit) => (bit === '1' ? ONE : ZERO)).join('') + MARK
}

function extract(text: string): { secret: string; message: string } {
  const start = text.indexOf(MARK)
  const end = start >= 0 ? text.indexOf(MARK, start + 1) : -1
  if (start < 0 || end < 0) return { secret: '', message: '没有找到零宽隐写标记' }
  const body = text.slice(start + 1, end)
  const bits = Array.from(body)
    .filter((char) => char === ZERO || char === ONE)
    .map((char) => (char === ONE ? '1' : '0'))
    .join('')
  if (bits.length < 8) return { secret: '', message: '标记内的二进制内容不完整' }
  const bytes = new Uint8Array(Math.floor(bits.length / 8))
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(bits.slice(index * 8, index * 8 + 8), 2)
  }
  try {
    return { secret: new TextDecoder('utf-8', { fatal: false }).decode(bytes), message: '' }
  } catch {
    return { secret: '', message: '解码失败，内容可能已损坏' }
  }
}

function stripZeroWidth(text: string): string {
  return Array.from(text)
    .filter((char) => !SUSPICIOUS.includes(char))
    .join('')
}

const COVER_SAMPLE = '这段文字看起来完全正常，但它可能藏着别人看不到的信息。'
const SECRET_SAMPLE = '会议改到周三下午三点'

export default function ZwspTool() {
  const [mode, setMode] = useState<Mode>('hide')
  const [secret, setSecret] = useState(SECRET_SAMPLE)
  const [cover, setCover] = useState(COVER_SAMPLE)
  const [payload, setPayload] = useState('')
  const toast = useToast()

  const outputs = useMemo(() => {
    if (mode === 'hide') {
      if (!secret) return { main: '', note: '请填写要隐藏的内容', detail: [] as string[] }
      const hidden = hide(secret)
      const result = (cover || '') + hidden
      return {
        main: result,
        note: '',
        detail: [
          `隐藏内容已编码为 ${Array.from(hidden).length} 个零宽字符`,
          `UTF-8 字节数：${new TextEncoder().encode(secret).length}`,
          '复制后粘到聊天工具或文档里，肉眼不可见',
        ],
      }
    }
    if (mode === 'extract') {
      if (!payload) return { main: '', note: '粘贴可能含隐写内容的文本', detail: [] }
      const { secret: found, message } = extract(payload)
      if (message) return { main: '', note: message, detail: [] }
      const cleaned = stripZeroWidth(payload)
      return {
        main: found,
        note: '',
        detail: [`去除零宽字符后的可见文本：${cleaned.slice(0, 120) || '（空）'}`, `可见字符数：${Array.from(cleaned).length}`],
      }
    }
    if (!payload) return { main: '', note: '粘贴需要清理的文本', detail: [] }
    const cleaned = stripZeroWidth(payload)
    const removed = Array.from(payload).length - Array.from(cleaned).length
    return {
      main: cleaned,
      note: '',
      detail: [`移除了 ${removed} 个不可见字符`, `清理后长度：${Array.from(cleaned).length}`],
    }
  }, [mode, secret, cover, payload])

  const stats = useMemo(() => {
    const source = mode === 'hide' ? outputs.main : payload
    return SUSPICIOUS.map((char) => ({
      char,
      name: `U+${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
      count: Array.from(source).filter((item) => item === char).length,
    })).filter((item) => item.count > 0)
  }, [mode, outputs.main, payload])

  const switchMode = (next: Mode) => {
    setMode(next)
    if (next === 'extract' && !payload) setPayload(outputs.main || '')
  }

  return (
    <ToolLayout
      title="零宽字符隐写"
      description="用不可见的零宽字符在正常文本里藏一段话，也能检测并还原别人藏的内容"
    >
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={switchMode}
            options={[
              { value: 'hide', label: '隐藏' },
              { value: 'extract', label: '提取' },
              { value: 'clean', label: '清理' },
            ]}
          />
        }
      >
        {mode === 'hide' ? (
          <>
            <div className={styles.field}>
              <span className={styles.label}>要隐藏的内容</span>
              <TextBox value={secret} onChange={setSecret} rows={3} placeholder="例如 会议改到周三下午三点" />
            </div>
            <div className={styles.field}>
              <span className={styles.label}>载体文本（可选，留空则只输出不可见内容）</span>
              <TextBox value={cover} onChange={setCover} rows={3} placeholder="这段文字看起来完全正常…" />
            </div>
          </>
        ) : (
          <TextBox
            value={payload}
            onChange={setPayload}
            rows={8}
            placeholder="粘贴含（或不含）零宽字符的文本"
          />
        )}
      </Panel>

      <Panel
        title={mode === 'extract' ? '提取结果' : mode === 'clean' ? '清理结果' : '生成的文本'}
        action={
          <Button
            disabled={!outputs.main}
            onClick={async () => {
              if (await copyText(outputs.main)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {outputs.note ? (
          <div className={styles.note}>{outputs.note}</div>
        ) : (
          <div className={styles.result}>{outputs.main || '—'}</div>
        )}
        {outputs.detail.length > 0 && (
          <div className={styles.detail}>
            {outputs.detail.map((item) => (
              <span key={item} className="chip">
                {item}
              </span>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="不可见字符统计">
        {stats.length === 0 ? (
          <div className="faint">当前文本里没有检测到零宽或不可见字符</div>
        ) : (
          <div className={styles.stats}>
            {stats.map((item) => (
              <div key={item.char} className={styles.stat}>
                <span className={styles.statName}>{item.name}</span>
                <span className={styles.statCount}>{item.count}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
