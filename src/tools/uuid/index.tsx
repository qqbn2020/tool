import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './uuid.module.css'

function makeUuid(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  // 降级实现（v4）
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export default function UuidTool() {
  const [count, setCount] = useState(10)
  const [uppercase, setUppercase] = useState(false)
  const [braces, setBraces] = useState(false)
  const [values, setValues] = useState<string[]>([])
  const toast = useToast()

  const generate = () => {
    const list = Array.from({ length: count }, () => {
      let v = makeUuid()
      if (uppercase) v = v.toUpperCase()
      if (braces) v = `{${v}}`
      return v
    })
    setValues(list)
  }

  return (
    <ToolLayout title="UUID 生成器" description="基于 crypto.randomUUID 生成标准 v4 UUID">
      <Panel
        title="生成设置"
        action={
          <Button onClick={generate}>
            生成 {count} 个
          </Button>
        }
      >
        <div className={styles.controls}>
          <label className={styles.field}>
            <span>生成数量</span>
            <input
              type="number"
              min={1}
              max={500}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
              className={styles.number}
            />
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
            大写
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={braces} onChange={(e) => setBraces(e.target.checked)} />
            带花括号
          </label>
        </div>
      </Panel>

      <Panel
        title={`结果 · ${values.length} 个`}
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              if (values.length && (await copyText(values.join('\n')))) toast('已复制全部', 'success')
            }}
            disabled={!values.length}
          >
            复制全部
          </Button>
        }
      >
        <ResultBox value={values.join('\n')} placeholder="点击上方按钮生成 UUID…" />
      </Panel>
    </ToolLayout>
  )
}
