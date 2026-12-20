import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './gcd-lcm.module.css'

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y) {
    const rest = x % y
    x = y
    y = rest
  }
  return x
}

const SAMPLE = '12 18 24'

export default function GcdLcmTool() {
  const [input, setInput] = useState(SAMPLE)
  const toast = useToast()

  const { gcdValue, lcmValue, steps, error } = useMemo(() => {
    const tokens = input.split(/[\s,，;；]+/).filter(Boolean)
    if (tokens.length === 0) return { gcdValue: '', lcmValue: '', steps: [] as string[], error: '' }
    if (tokens.length > 40) return { gcdValue: '', lcmValue: '', steps: [], error: '一次最多计算 40 个数' }
    const numbers: bigint[] = []
    for (const token of tokens) {
      if (!/^-?\d+$/.test(token)) return { gcdValue: '', lcmValue: '', steps: [], error: `「${token}」不是整数` }
      numbers.push(BigInt(token))
    }
    const gcdSteps: string[] = []
    let currentGcd = numbers[0]
    for (let index = 1; index < numbers.length; index++) {
      const next = gcd(currentGcd, numbers[index])
      gcdSteps.push(`gcd(${currentGcd}, ${numbers[index]}) = ${next}`)
      currentGcd = next
    }
    if (numbers.length === 1) gcdSteps.push(`只有一个数，gcd = ${currentGcd}`)

    const lcmSteps: string[] = []
    let currentLcm = numbers[0] < 0n ? -numbers[0] : numbers[0]
    for (let index = 1; index < numbers.length; index++) {
      const value = numbers[index] < 0n ? -numbers[index] : numbers[index]
      if (currentLcm === 0n || value === 0n) {
        currentLcm = 0n
        lcmSteps.push(`含 0，lcm = 0`)
        break
      }
      const next = (currentLcm / gcd(currentLcm, value)) * value
      lcmSteps.push(`lcm(${currentLcm}, ${value}) = ${next}`)
      currentLcm = next
    }
    if (numbers.length === 1) lcmSteps.push(`只有一个数，lcm = ${currentLcm}`)

    return {
      gcdValue: currentGcd.toString(),
      lcmValue: currentLcm.toString(),
      steps: [...gcdSteps, ...lcmSteps],
      error: '',
    }
  }, [input])

  const output = useMemo(() => {
    if (error || !gcdValue) return ''
    return `数字：${input.trim()}\n最大公约数：${gcdValue}\n最小公倍数：${lcmValue}`
  }, [error, gcdValue, lcmValue, input])

  return (
    <ToolLayout
      title="最大公约数与最小公倍数"
      description="输入任意多个整数（空格或逗号分隔），求整体 GCD 与 LCM，支持大整数"
    >
      <Panel
        title="整数列表"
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
        <TextBox value={input} onChange={setInput} rows={3} placeholder="例如 12 18 24 或 36,48,60" />
        <div className={styles.tips}>
          <span className="chip">空格 / 逗号 / 分号 / 换行都可作分隔</span>
          <span className="chip">负数按绝对值计算</span>
          <span className="chip">含 0 时最小公倍数为 0</span>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? <div className={styles.error}>{error}</div> : <ResultBox value={output} rows={4} />}
        {!error && steps.length > 0 && (
          <div className={styles.steps}>
            {steps.map((step, index) => (
              <div key={`${step}-${index}`} className={styles.step}>
                {step}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
