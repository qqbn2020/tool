import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type CharType = 'all' | 'alnum' | 'alpha' | 'num' | 'lower' | 'upper'

const POOLS: Record<CharType, string> = {
  all: 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  alpha: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  num: '0123456789',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
}

const randomIndex = (max: number) => {
  const buffer = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / max) * max
  let value = 0
  do {
    crypto.getRandomValues(buffer)
    value = buffer[0]
  } while (value >= limit)
  return value % max
}

export default function PasswordBatchTool() {
  const [count, setCount] = useState('20')
  const [length, setLength] = useState('16')
  const [charType, setCharType] = useState<CharType>('all')
  const [prefix, setPrefix] = useState('')
  const [dedupe, setDedupe] = useState<'on' | 'off'>('on')
  const [list, setList] = useState<string[]>([])
  const toast = useToast()

  const len = Math.max(4, Math.min(64, Number(length) || 16))
  const total = Math.max(1, Math.min(500, Number(count) || 20))
  const pool = POOLS[charType]

  const entropy = useMemo(() => len * Math.log2(pool.length), [len, pool])

  const generate = () => {
    const seen = new Set<string>()
    const result: string[] = []
    let guard = 0
    while (result.length < total && guard < total * 40) {
      guard++
      let text = prefix
      for (let i = 0; i < len; i++) text += pool[randomIndex(pool.length)]
      if (dedupe === 'on' && seen.has(text)) continue
      seen.add(text)
      result.push(text)
    }
    setList(result)
    toast(`已生成 ${result.length} 条`, 'success')
  }

  const text = list.join('\n')

  return (
    <ToolLayout
      title="批量密码生成"
      description="用 crypto.getRandomValues 生成强随机密码，可一次导出多行，适合批量开账号、发初始密码。字符集排除易混字符（l/1/O/0）。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="数量">
            <Input value={count} onChange={setCount} type="number" min={1} max={500} ariaLabel="数量" />
          </Field>
          <Field label="每条长度">
            <Input value={length} onChange={setLength} type="number" min={4} max={64} ariaLabel="长度" />
          </Field>
          <Field label="字符集">
            <Segmented
              value={charType}
              onChange={value => setCharType(value as CharType)}
              options={[
                { value: 'all', label: '去混淆' },
                { value: 'alnum', label: '全字母数字' },
                { value: 'num', label: '纯数字' },
                { value: 'lower', label: '小写' },
              ]}
            />
          </Field>
          <Field label="去重">
            <Segmented
              value={dedupe}
              onChange={value => setDedupe(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '不重复' },
                { value: 'off', label: '允许重复' },
              ]}
            />
          </Field>
        </div>
        <Field label="前缀" hint="可选，例如统一加部门缩写">
          <Input value={prefix} onChange={setPrefix} placeholder="例如 dev-" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap' }}>
          <Button onClick={generate}>生成</Button>
          <span className="chip mono">字符池 {pool.length} 个</span>
          <span className="chip mono">熵 ≈ {entropy.toFixed(1)} bit</span>
        </div>
      </Panel>

      <Panel
        title={`结果（${list.length}）`}
        action={
          <Button
            variant="ghost"
            disabled={list.length === 0}
            onClick={() => {
              void copyText(text)
              toast('已复制全部', 'success')
            }}
          >
            复制全部
          </Button>
        }
      >
        <ResultBox value={text} placeholder="点击生成后这里显示密码列表，每行一条" rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>熵低于 60 bit 的密码在现代离线爆破下并不安全，常见建议是 72 bit 以上。</li>
          <li>这里用拒绝采样消除取模偏差，保证每个字符等概率，不是简单的 random() 取模。</li>
          <li>初始密码仍应要求首次登录修改；不要用同一批密码给多个系统共用。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
