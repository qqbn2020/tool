import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const order = (key: string): number[] => {
  const letters = key.toUpperCase().replace(/[^A-Z]/g, '').split('')
  return letters
    .map((letter, index) => ({ letter, index }))
    .sort((left, right) => left.letter.localeCompare(right.letter) || left.index - right.index)
    .map((item) => item.index)
}

const encrypt = (text: string, key: string) => {
  const clean = text.toUpperCase().replace(/[^A-Z]/g, '')
  const width = key.length
  const rows = Math.ceil(clean.length / width) || 1
  const grid: string[][] = []
  let cursor = 0
  for (let row = 0; row < rows; row++) {
    const line: string[] = []
    for (let col = 0; col < width; col++) {
      const char = clean[cursor]
      line.push(char ?? 'X')
      cursor += char ? 1 : 0
    }
    grid.push(line)
  }
  const columns = order(key)
  let cipher = ''
  for (const col of columns) for (const line of grid) cipher += line[col]
  return { cipher, grid, columns, plainLength: clean.length, padded: rows * width - clean.length }
}

const decrypt = (text: string, key: string, plainLength: number, padded: number) => {
  const clean = text.toUpperCase().replace(/[^A-Z]/g, '')
  const width = key.length
  const rows = Math.ceil(clean.length / width)
  const columns = order(key)
  const grid: string[][] = Array.from({ length: rows }, () => new Array<string>(width).fill(''))
  let cursor = 0
  for (const col of columns) {
    for (let row = 0; row < rows; row++) {
      grid[row][col] = clean[cursor] ?? ''
      cursor += 1
    }
  }
  const flat = grid.flat().join('')
  const text2 = padded > 0 && plainLength > 0 ? flat.slice(0, flat.length - padded) : flat
  return { text: text2, rows, columns }
}

export default function ColumnarTool() {
  const [key, setKey] = useState('ZEBRAS')
  const [mode, setMode] = useState<'encode' | 'decrypt'>('encode')
  const [text, setText] = useState('WE ARE DISCOVERED FLEE AT ONCE')
  const [cipherText, setCipherText] = useState('EVLNXACDTXESEAXROFOXDEECXWIREE')
  const [plainLength, setPlainLength] = useState('25')
  const [padded, setPadded] = useState('5')
  const toast = useToast()

  const encoded = useMemo(() => {
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '')
    if (cleanKey.length < 2) return null
    return encrypt(text, cleanKey)
  }, [text, key])

  const decrypted = useMemo(() => {
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '')
    if (cleanKey.length < 2) return null
    return decrypt(cipherText, cleanKey, Number(plainLength) || 0, Number(padded) || 0)
  }, [cipherText, key, plainLength, padded])

  const keyLetters = key.toUpperCase().replace(/[^A-Z]/g, '').split('')

  return (
    <ToolLayout title="列置换密码" description="把文字按关键词宽度排成网格，再按关键词字母序读列——字母不变，顺序全乱">
      <Panel
        title="设置"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '加密' },
              { value: 'decrypt', label: '解密' },
            ]}
          />
        }
      >
        <Field label="关键词" hint="字母越不重复越安全，宽度就是它的长度">
          <Input value={key} onChange={setKey} placeholder="ZEBRAS" ariaLabel="关键词" />
        </Field>
      </Panel>

      {mode === 'encode' ? (
        <>
          <Panel
            title="明文"
            action={
              <Button
                variant="ghost"
                onClick={() => encoded && copyText(encoded.cipher).then((ok) => toast(ok ? '已复制密文' : '复制失败', ok ? 'success' : 'error'))}
              >
                复制密文
              </Button>
            }
          >
            <Field label="非字母字符会被丢弃，末行不足补 X">
              <TextBox value={text} onChange={setText} rows={3} placeholder="WE ARE DISCOVERED" />
            </Field>
            {encoded && (
              <div className="mono" style={{ marginTop: 12, fontSize: 14, wordBreak: 'break-all', letterSpacing: 1 }}>
                {encoded.cipher}
              </div>
            )}
          </Panel>

          {encoded && (
            <Panel title="网格与读取顺序">
              <table className="data-table" style={{ textAlign: 'center' }}>
                <thead>
                  <tr>
                    {keyLetters.map((letter, index) => (
                      <th key={index}>
                        {letter}
                        <div className="faint" style={{ fontSize: 11 }}>第 {encoded.columns.indexOf(index) + 1} 个读</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {encoded.grid.map((line, row) => (
                    <tr key={row}>
                      {line.map((char, col) => (
                        <td key={col} className="mono">{char}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="faint" style={{ marginTop: 10 }}>
                明文 {encoded.plainLength} 个字母，补 {encoded.padded} 个 X；按列号顺序依次整列抄出，得到上面的密文。
              </p>
            </Panel>
          )}
        </>
      ) : (
        <>
          <Panel title="密文">
            <Field label="密文字母串">
              <TextBox value={cipherText} onChange={setCipherText} rows={3} placeholder="EVLNACED…" />
            </Field>
            <div className="row" style={{ gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
              <Field label="明文字母数" inline hint="用于去除末尾补齐的 X">
                <Input value={plainLength} onChange={setPlainLength} type="number" min={0} ariaLabel="明文字母数" />
              </Field>
              <Field label="补齐位数" inline>
                <Input value={padded} onChange={setPadded} type="number" min={0} ariaLabel="补齐位数" />
              </Field>
            </div>
          </Panel>
          <Panel title="解密结果">
            {decrypted ? (
              <div className="mono" style={{ fontSize: 14, wordBreak: 'break-all', lineHeight: 1.9 }}>{decrypted.text || '—'}</div>
            ) : (
              <p className="faint" style={{ margin: 0 }}>关键词至少要 2 个字母</p>
            )}
            <p className="faint" style={{ marginTop: 10 }}>
              不知道宽度就只能暴力试：宽度 2–12 各试一遍，看哪一版像人话。所以列置换单用不够，实战里会和其它密码叠加。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
