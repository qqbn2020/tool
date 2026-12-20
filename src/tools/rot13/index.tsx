import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const rotate = (text: string, shift: number): string => {
  const offset = ((shift % 26) + 26) % 26
  return text.replace(/[a-z]/gi, (char) => {
    const base = char === char.toLowerCase() ? 97 : 65
    return String.fromCharCode(((char.charCodeAt(0) - base + offset + 26) % 26) + base)
  })
}

export default function Rot13Tool() {
  const [raw, setRaw] = useState('Pbzr onpx gb Oevatvat')
  const [shift, setShift] = useState(13)
  const [mode, setMode] = useState<'encode' | 'decode'>('decode')
  const toast = useToast()

  const output = useMemo(() => rotate(raw, mode === 'encode' ? shift : -shift), [raw, shift, mode])

  return (
    <ToolLayout title="ROT 位移密码" description="字母表整体位移，位移 13 就是 ROT13；同一张表既能加密也能解密">
      <Panel
        title="参数"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '加密（+n）' },
              { value: 'decode', label: '解密（−n）' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 16, alignItems: 'center' }}>
          <Field label={`位移量 ${shift}`} inline>
            <Range value={shift} onChange={setShift} min={1} max={25} ariaLabel="位移量" />
          </Field>
          <Button variant="ghost" onClick={() => setShift(13)}>
            ROT13
          </Button>
          <Button variant="ghost" onClick={() => setShift(5)}>
            ROT5
          </Button>
          <Button variant="ghost" onClick={() => setShift(1)}>
            ROT1
          </Button>
        </div>
        <p className="faint" style={{ marginTop: 8 }}>
          ROT13 的位移量是 13，加密两次即还原，所以没有单独的「解密」；其他位移需要反向减回去。
        </p>
      </Panel>

      <Panel
        title="输入"
        action={
          <Button variant="ghost" onClick={() => copyText(output).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={4} placeholder="粘贴密文或明文" />
      </Panel>

      <Panel title="结果">
        <ResultBox value={output} rows={5} />
      </Panel>
    </ToolLayout>
  )
}
