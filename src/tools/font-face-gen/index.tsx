import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function FontFaceGenTool() {
  const [family, setFamily] = useState('MyFont')
  const [path, setPath] = useState('/fonts/myfont')
  const [weight, setWeight] = useState('400')
  const [style, setStyle] = useState<'normal' | 'italic'>('normal')
  const [display, setDisplay] = useState('swap')
  const [subset, setSubset] = useState('')
  const [variable, setVariable] = useState<'off' | 'on'>('off')
  const [weightMax, setWeightMax] = useState('900')
  const toast = useToast()

  const css = useMemo(() => {
    const weightValue = variable === 'on' ? `${weight} ${weightMax}` : weight
    const lines: string[] = []
    lines.push('@font-face {')
    lines.push(`  font-family: '${family}';`)
    lines.push(`  src: url('${path}.woff2') format('woff2'),`)
    lines.push(`       url('${path}.woff') format('woff');`)
    lines.push(`  font-weight: ${weightValue};`)
    lines.push(`  font-style: ${style};`)
    lines.push(`  font-display: ${display};`)
    if (subset.trim()) lines.push(`  unicode-range: ${subset.trim()};`)
    lines.push('}')
    if (variable === 'on') {
      lines.push('')
      lines.push('/* 可变字体：同一文件覆盖整个字重区间 */')
      lines.push(`body { font-family: '${family}', system-ui, sans-serif; }`)
    }
    lines.push('')
    lines.push('/* 字体加载期间先用系统字体，避免文字长时间不可见 */')
    lines.push(`.font-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')} {`)
    lines.push(`  font-family: '${family}', system-ui, -apple-system, 'Segoe UI', sans-serif;`)
    lines.push('}')
    return lines.join('\n')
  }, [family, path, weight, weightMax, style, display, subset, variable])

  return (
    <ToolLayout
      title="font-face 生成"
      description="生成 @font-face 规则，cover woff2 / woff 双格式、font-display 策略、可变字重区间与 unicode-range 子集，并附带回退字体栈。"
    >
      <Panel title="字体">
        <div className="grid2">
          <Field label="family 名称">
            <Input value={family} onChange={setFamily} placeholder="MyFont" />
          </Field>
          <Field label="文件路径（不含扩展名）">
            <Input value={path} onChange={setPath} placeholder="/fonts/myfont" />
          </Field>
          <Field label="字重">
            <Segmented
              value={weight}
              onChange={setWeight}
              options={[
                { value: '300', label: '300' },
                { value: '400', label: '400' },
                { value: '500', label: '500' },
                { value: '700', label: '700' },
              ]}
            />
          </Field>
          <Field label="字形">
            <Segmented
              value={style}
              onChange={value => setStyle(value as 'normal' | 'italic')}
              options={[
                { value: 'normal', label: 'normal' },
                { value: 'italic', label: 'italic' },
              ]}
            />
          </Field>
          <Field label="font-display">
            <Segmented
              value={display}
              onChange={setDisplay}
              options={[
                { value: 'swap', label: 'swap' },
                { value: 'fallback', label: 'fallback' },
                { value: 'optional', label: 'optional' },
                { value: 'block', label: 'block' },
              ]}
            />
          </Field>
          <Field label="可变字体">
            <Segmented
              value={variable}
              onChange={value => setVariable(value as 'off' | 'on')}
              options={[
                { value: 'off', label: '静态' },
                { value: 'on', label: '可变' },
              ]}
            />
          </Field>
        </div>
        {variable === 'on' && (
          <Field label="字重上限">
            <Input value={weightMax} onChange={setWeightMax} placeholder="900" />
          </Field>
        )}
        <Field label="unicode-range（可选）" hint="只加载需要的字符段，例如 U+4E00-9FFF 表示常用汉字">
          <Input value={subset} onChange={setSubset} placeholder="U+0000-00FF, U+4E00-9FFF" />
        </Field>
      </Panel>

      <Panel
        title="CSS"
        action={
          <Button
            onClick={() => {
              void copyText(css)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={css} rows={16} />
      </Panel>

      <Panel title="选择 font-display">
        <table className="data-table">
          <thead>
            <tr>
              <th>取值</th>
              <th>行为</th>
              <th>适用</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="mono">swap</td><td>立刻用回退字体，字体到达后替换</td><td>正文，优先保证可读</td></tr>
            <tr><td className="mono">fallback</td><td>短暂不可见（约 100ms），之后先回退再换</td><td>折中方案</td></tr>
            <tr><td className="mono">optional</td><td>网络慢就直接用回退字体，本次不换</td><td>装饰性字体</td></tr>
            <tr><td className="mono">block</td><td>长时间等待（约 3s）后才回退</td><td>图标字体</td></tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
