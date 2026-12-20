import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './cjk.module.css'

type Mode = 'toHalf' | 'toFull' | 'zhToEn' | 'enToZh'

const ZH_TO_EN: Record<string, string> = {
  '，': ',', '。': '.', '！': '!', '？': '?', '；': ';', '：': ':', '、': ',',
  '“': '"', '”': '"', '‘': "'", '’': "'", '（': '(', '）': ')',
  '《': '<', '》': '>', '【': '[', '】': ']', '—': '-', '…': '...', '～': '~',
  '　': ' ', '〈': '<', '〉': '>', '「': '"', '」': '"',
}

const EN_TO_ZH: Record<string, string> = {
  ',': '，', '.': '。', '!': '！', '?': '？', ';': '；', ':': '：',
  '(': '（', ')': '）', '[': '【', ']': '】', '<': '《', '>': '》',
  '"': '“', "'": '‘',
}

function toHalfWidth(text: string): string {
  return Array.from(text)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0
      if (code === 0x3000) return ' '
      if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0)
      return char
    })
    .join('')
}

function toFullWidth(text: string): string {
  return Array.from(text)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0
      if (code === 0x20) return '\u3000'
      if (code >= 0x21 && code <= 0x7e) return String.fromCharCode(code + 0xfee0)
      return char
    })
    .join('')
}

function replaceMap(text: string, map: Record<string, string>): string {
  return Array.from(text)
    .map((char) => map[char] ?? char)
    .join('')
}

function convert(text: string, mode: Mode): string {
  switch (mode) {
    case 'toHalf':
      return toHalfWidth(text)
    case 'toFull':
      return toFullWidth(text)
    case 'zhToEn':
      return replaceMap(text, ZH_TO_EN)
    default:
      return replaceMap(text, EN_TO_ZH)
  }
}

const SAMPLE = 'Ｈｅｌｌｏ　Ｗｏｒｌｄ！这是一段（中文）文字，请检查标点：逗号、句号。'

export default function CjkTool() {
  const [mode, setMode] = useState<Mode>('toHalf')
  const [input, setInput] = useState(SAMPLE)
  const toast = useToast()

  const output = useMemo(() => convert(input, mode), [input, mode])

  return (
    <ToolLayout
      title="全角 / 半角转换"
      description="代码里混进了全角空格、中文标点混用都能一键规整；支持全角半角互转与中英标点互换"
    >
      <Panel
        title="原始文本"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={7} placeholder="粘贴需要处理的文本…" />
        <div className={styles.options}>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'toHalf', label: '全角 → 半角' },
              { value: 'toFull', label: '半角 → 全角' },
              { value: 'zhToEn', label: '中文标点 → 英文' },
              { value: 'enToZh', label: '英文标点 → 中文' },
            ]}
          />
        </div>
        <div className={styles.stats}>
          <span className="chip">字符数 {Array.from(input).length}</span>
          <span className="chip">码点长度 {input.length}</span>
        </div>
      </Panel>

      <Panel
        title="转换结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制转换结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={8} placeholder="转换结果会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
