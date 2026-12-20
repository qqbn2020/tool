import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toDump = (bytes: Uint8Array, width: number, showOffset: boolean): string => {
  const lines: string[] = []
  for (let offset = 0; offset < bytes.length; offset += width) {
    const slice = bytes.slice(offset, offset + width)
    const hex = [...slice].map((byte) => byte.toString(16).padStart(2, '0')).join(' ')
    const padded = hex.padEnd(width * 3 - 1, ' ')
    const ascii = [...slice].map((byte) => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '.')).join('')
    lines.push(`${showOffset ? offset.toString(16).padStart(8, '0') + '  ' : ''}${padded}  |${ascii}|`)
  }
  return lines.join('\n')
}

const fromHex = (text: string): string => {
  const cleaned = text.replace(/0x/gi, '').replace(/[^0-9a-f]/gi, '')
  if (cleaned.length === 0) return ''
  if (cleaned.length % 2 !== 0) return '十六进制位数是奇数，无法按字节还原'
  const bytes = new Uint8Array(cleaned.length / 2)
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(cleaned.slice(index * 2, index * 2 + 2), 16)
  }
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  } catch {
    return [...bytes].map((byte) => String.fromCharCode(byte)).join('')
  }
}

export default function HexDumpTool() {
  const [mode, setMode] = useState<'toHex' | 'toText'>('toHex')
  const [raw, setRaw] = useState('ToolHub 在线工具箱\nhex dump demo')
  const [width, setWidth] = useState('16')
  const [offset, setOffset] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const out = useMemo(() => {
    if (mode === 'toText') {
      const text = fromHex(raw)
      return { error: '', value: text, note: `${(raw.replace(/[^0-9a-f]/gi, '').length / 2).toFixed(0)} 字节` }
    }
    const bytes = new TextEncoder().encode(raw)
    const perLine = Math.max(4, Math.min(32, Number(width) || 16))
    return {
      error: '',
      value: toDump(bytes, perLine, offset === 'on'),
      note: `${bytes.length} 字节（UTF-8 编码后）`,
    }
  }, [mode, raw, width, offset])

  return (
    <ToolLayout title="十六进制查看器" description="排查乱码、看协议报文、确认 BOM 时，一眼看出每个字节">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'toHex' | 'toText')}
            options={[
              { value: 'toHex', label: '文本 → hex' },
              { value: 'toText', label: 'hex → 文本' },
            ]}
          />
        }
      >
        <Field label={mode === 'toHex' ? '文本（按 UTF-8 编码）' : '十六进制串'} hint={mode === 'toText' ? '空格、换行、0x 前缀都会被忽略' : '换行也会被编码成 0a'}>
          <TextBox value={raw} onChange={setRaw} rows={5} placeholder={mode === 'toHex' ? 'hello' : '68 65 6c 6c 6f'} />
        </Field>
        {mode === 'toHex' && (
          <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Field label="每行字节数" inline hint="4–32">
              <Input value={width} onChange={setWidth} type="number" min={4} max={32} ariaLabel="每行字节数" />
            </Field>
            <Segmented
              value={offset}
              onChange={(value) => setOffset(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '显示偏移' },
                { value: 'off', label: '隐藏偏移' },
              ]}
            />
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={out.value} rows={12} />
        <p className="faint mono" style={{ marginTop: 10 }}>{out.note}</p>
        {mode === 'toText' && out.value.length === 0 && (
          <p className="faint" style={{ color: 'var(--warning)' }}>
            没有可还原的内容（或全是不可见控制字符）。
          </p>
        )}
      </Panel>
    </ToolLayout>
  )
}
