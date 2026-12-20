import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const rot47Char = (code: number) => {
  if (code < 33 || code > 126) return String.fromCharCode(code)
  return String.fromCharCode(33 + ((code - 33 + 47) % 94))
}

const convert = (text: string, skipNewline: boolean) =>
  Array.from(text)
    .map(ch => {
      const code = ch.charCodeAt(0)
      if (skipNewline && (ch === '\n' || ch === '\r' || ch === '\t')) return ch
      return rot47Char(code)
    })
    .join('')

export default function Rot47Tool() {
  const [input, setInput] = useState('Hello, World! ROT47 是自反的编码。')
  const [upper, setUpper] = useState(true)
  const [skipNewline, setSkipNewline] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    const encoded = convert(input, skipNewline)
    const roundTrip = convert(encoded, skipNewline)
    const printable = Array.from(input).filter(c => c.charCodeAt(0) >= 33 && c.charCodeAt(0) <= 126).length
    const total = Array.from(input).length
    return { encoded, roundTrip, printable, total, changed: total - printable }
  }, [input, skipNewline])

  const output = upper ? result.encoded : result.encoded.toUpperCase()

  return (
    <ToolLayout title="ROT47 编解码" description="对 33–126 的可打印 ASCII 做 47 位轮转，同一操作即可编码也可解码。">
      <Panel title="选项">
        <Segmented
          value={upper ? 'raw' : 'upper'}
          onChange={v => setUpper(v === 'raw')}
          options={[
            { value: 'raw', label: '原样输出' },
            { value: 'upper', label: '全部转大写' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={skipNewline ? 'primary' : 'ghost'} onClick={() => setSkipNewline(v => !v)}>
            保留换行与制表符：{skipNewline ? '开' : '关'}
          </Button>
        </div>
      </Panel>

      <Panel title="输入">
        <Field label="文本" hint={`${result.total} 个字符，其中 ${result.printable} 个在可转换区间，${result.changed} 个保持不变`}>
          <TextBox value={input} onChange={setInput} rows={8} />
        </Field>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={8} />
      </Panel>

      <Panel title="自反校验">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className={result.roundTrip === input ? 'chip chip-ok' : 'chip'} style={{ display: 'inline-block' }}>
            {result.roundTrip === input ? '两次转换可还原原文' : '未能还原（含非 ASCII 字符，属正常）'}
          </span>
        </div>
        <div className="faint" style={{ marginTop: 8 }}>还原结果：{result.roundTrip.slice(0, 120)}</div>
      </Panel>

      <Panel title="区间对照">
        <table className="data-table">
          <thead><tr><th>原字符</th><th>码位</th><th>转换后</th><th>新码位</th></tr></thead>
          <tbody>
            {['A', 'Z', 'a', 'z', '0', '9', '!', '~', ' '].map(ch => {
              const out = rot47Char(ch.charCodeAt(0))
              return (
                <tr key={ch}>
                  <td className="mono">{ch === ' ' ? '␠' : ch}</td>
                  <td className="mono">{ch.charCodeAt(0)}</td>
                  <td className="mono">{out === ' ' ? '␠' : out}</td>
                  <td className="mono">{out.charCodeAt(0)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>ROT47 在 94 个可打印 ASCII 字符间轮转 47 位，因此加解密是同一个函数，连写两次回到原文。</li>
          <li>它只处理 ASCII，中文等非 ASCII 字符保持不变，所以不能用来加密中文内容。</li>
          <li>与 ROT13 相比覆盖数字与符号，常见于论坛防剧透、轻度混淆，不构成任何安全性。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
