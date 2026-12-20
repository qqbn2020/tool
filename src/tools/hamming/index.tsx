import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parity = (bits: number[]): number => bits.reduce((acc, bit) => acc ^ bit, 0)

const encodeNibble = (nibble: number[]): number[] => {
  const [d1, d2, d3, d4] = nibble
  const p1 = parity([d1, d2, d4])
  const p2 = parity([d1, d3, d4])
  const p4 = parity([d2, d3, d4])
  return [p1, p2, d1, p4, d2, d3, d4]
}

interface Word {
  nibble: string
  code: string
  parity: string
}

const encodeText = (text: string) => {
  const bytes = new TextEncoder().encode(text)
  const bits: number[] = []
  for (const byte of bytes) for (let index = 7; index >= 0; index--) bits.push((byte >> index) & 1)
  const words: Word[] = []
  for (let index = 0; index < bits.length; index += 4) {
    const nibble = bits.slice(index, index + 4)
    while (nibble.length < 4) nibble.push(0)
    const code = encodeNibble(nibble)
    words.push({
      nibble: nibble.join(''),
      code: code.join(''),
      parity: `p1=${code[0]} p2=${code[1]} p4=${code[3]}`,
    })
  }
  return { words, bits: words.map((word) => word.code).join(''), bytes: [...bytes] }
}

const decodeBits = (raw: string) => {
  const bits = raw.replace(/[^01]/g, '').split('').map(Number)
  if (bits.length === 0) return { error: '请输入 01 位串', corrected: 0, text: '', detail: [] as string[], nibbles: [] as string[] }
  if (bits.length % 7 !== 0) return { error: `位串长度 ${bits.length} 不是 7 的倍数，汉明 (7,4) 每 7 位一组`, corrected: 0, text: '', detail: [], nibbles: [] }
  const nibbles: string[] = []
  const detail: string[] = []
  let corrected = 0
  for (let start = 0; start < bits.length; start += 7) {
    const group = bits.slice(start, start + 7)
    const s1 = group[0] ^ group[2] ^ group[4] ^ group[6]
    const s2 = group[1] ^ group[2] ^ group[5] ^ group[6]
    const s4 = group[3] ^ group[4] ^ group[5] ^ group[6]
    const syndrome = s1 + s2 * 2 + s4 * 4
    if (syndrome !== 0) {
      corrected += 1
      group[syndrome - 1] ^= 1
      detail.push(`第 ${start / 7 + 1} 组：校验子 ${syndrome} → 翻转第 ${syndrome} 位`)
    }
    nibbles.push(`${group[2]}${group[4]}${group[5]}${group[6]}`)
  }
  const bitList: number[] = []
  for (const nibble of nibbles) for (const bit of nibble) bitList.push(Number(bit))
  const bytes: number[] = []
  for (let index = 0; index < bitList.length; index += 8) {
    if (index + 8 > bitList.length) break
    bytes.push(parseInt(bitList.slice(index, index + 8).join(''), 2))
  }
  let text = ''
  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes))
  } catch {
    text = ''
  }
  return { error: '', corrected, text, detail, nibbles }
}

export default function HammingTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [text, setText] = useState('Hi')
  const [code, setCode] = useState('1101001 1010101')
  const toast = useToast()

  const encoded = useMemo(() => encodeText(text), [text])
  const decoded = useMemo(() => decodeBits(code), [code])

  return (
    <ToolLayout title="汉明码" description="每 4 位数据加 3 位校验，能发现并纠正任意 1 位翻转——早期内存 ECC 就是这么干的">
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '文本 → 汉明码' },
              { value: 'decode', label: '汉明码 → 文本（纠错）' },
            ]}
          />
        }
      >
        <p className="faint" style={{ margin: 0 }}>
          码字 7 位排列为 p1 p2 d1 p4 d2 d3 d4，第 1、2、4 位是校验位，覆盖位置按下标二进制中对应位为 1 的那些位，偶校验。
        </p>
      </Panel>

      {mode === 'encode' ? (
        <>
          <Panel title="原文">
            <Field label="文本" hint="按 UTF-8 转字节后逐 4 位编码">
              <TextBox value={text} onChange={setText} rows={3} placeholder="Hi" />
            </Field>
          </Panel>
          <Panel
            title={`编码结果（${encoded.words.length} 组，${encoded.bits.length} 位）`}
            action={
              <Button variant="ghost" onClick={() => copyText(encoded.bits).then((ok) => toast(ok ? '已复制位串' : '复制失败', ok ? 'success' : 'error'))}>
                复制位串
              </Button>
            }
          >
            <div className="mono" style={{ fontSize: 12.5, wordBreak: 'break-all', lineHeight: 2 }}>
              {encoded.bits || '（空）'}
            </div>
            {encoded.words.length > 0 && (
              <table className="data-table" style={{ marginTop: 12 }}>
                <thead>
                  <tr>
                    <th style={{ width: 70 }}>#</th>
                    <th>数据位</th>
                    <th>校验位</th>
                    <th>码字（7 位）</th>
                  </tr>
                </thead>
                <tbody>
                  {encoded.words.slice(0, 16).map((word, index) => (
                    <tr key={index}>
                      <td className="faint">{index + 1}</td>
                      <td className="mono">{word.nibble}</td>
                      <td className="mono">{word.parity}</td>
                      <td className="mono">{word.code}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </>
      ) : (
        <>
          <Panel title="收到的码字" action={<span className="faint" style={{ fontSize: 12 }}>空格、换行会被忽略</span>}>
            <Field label="01 位串" hint="长度需为 7 的倍数；随便改一位试试纠错">
              <TextBox value={code} onChange={setCode} rows={4} placeholder="1101001" />
            </Field>
          </Panel>
          <Panel title="解码结果">
            {decoded.error ? (
              <p className="faint" style={{ margin: 0 }}>{decoded.error}</p>
            ) : (
              <>
                <table className="data-table">
                  <tbody>
                    <tr>
                      <td style={{ width: 160 }}>纠正位数</td>
                      <td className="mono">{decoded.corrected} 位{decoded.corrected === 0 ? '（无错误）' : ''}</td>
                    </tr>
                    <tr>
                      <td>还原文本</td>
                      <td className="mono">{decoded.text || '（无法解码为 UTF-8 文本，可能只截了一段）'}</td>
                    </tr>
                    <tr>
                      <td>数据位</td>
                      <td className="mono" style={{ wordBreak: 'break-all' }}>{decoded.nibbles.join(' ') || '—'}</td>
                    </tr>
                  </tbody>
                </table>
                {decoded.detail.length > 0 && (
                  <p className="mono faint" style={{ marginTop: 10, lineHeight: 1.9 }}>
                    {decoded.detail.join('；')}
                  </p>
                )}
              </>
            )}
            <p className="faint" style={{ marginTop: 10 }}>
              校验子（syndrome）直接就是出错位的位置编号：0 表示没错，1–7 表示该位翻了。汉明码只能纠 1 位、检出 2 位，
              再多就超出它的能力。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
