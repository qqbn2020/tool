import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const atbash = (text: string, digits: boolean): string =>
  text.replace(/[a-zA-Z0-9]/g, (char) => {
    if (/[0-9]/.test(char)) return digits ? String(9 - Number(char)) : char
    const base = char === char.toLowerCase() ? 97 : 65
    return String.fromCharCode(base + 25 - (char.charCodeAt(0) - base))
  })

export default function AtbashTool() {
  const [raw, setRaw] = useState('ToolHub secret')
  const [digits, setDigits] = useState<'on' | 'off'>('off')
  const toast = useToast()

  const output = useMemo(() => atbash(raw, digits === 'on'), [raw, digits])
  const mapping = useMemo(
    () => Array.from('abcdefghijklmnopqrstuvwxyz').map((char) => `${char}→${atbash(char, false)}`).join('  '),
    [],
  )

  return (
    <ToolLayout title="埃特巴什密码" description="a 换 z、b 换 y 的首尾对调替换，自反：加密一次解密一次就回到原文">
      <Panel
        title="输入"
        action={
          <Segmented
            value={digits}
            onChange={setDigits}
            options={[
              { value: 'off', label: '只换字母' },
              { value: 'on', label: '数字也对调' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={4} placeholder="输入明文或密文" />
        <div style={{ marginTop: 12 }}>
          <Button variant="ghost" onClick={() => copyText(output).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        <ResultBox value={output} rows={4} />
      </Panel>

      <Panel title="字母对照表">
        <p className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 2, wordBreak: 'break-all' }}>
          {mapping}
        </p>
        <p className="faint" style={{ marginTop: 10 }}>
          埃特巴什是最简单的自反替换：位移表固定、没有密钥，任何频率分析一秒就能破。
        </p>
      </Panel>
    </ToolLayout>
  )
}
