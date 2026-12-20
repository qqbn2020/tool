import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './mask.module.css'

type Kind = 'phone' | 'idcard' | 'email' | 'bank' | 'ipv4'

const KIND_LABEL: Record<Kind, string> = {
  phone: '手机号',
  idcard: '身份证号',
  email: '邮箱',
  bank: '银行卡号',
  ipv4: 'IPv4 地址',
}

const PATTERNS: Record<Kind, RegExp> = {
  idcard: /[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]/g,
  bank: /\b\d{16,19}\b/g,
  email: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  ipv4: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  phone: /1[3-9]\d{9}/g,
}

const SAMPLE = `用户张三，手机号 13812345678，备用 15987654321。
身份证 110101199003074512，邮箱 zhangsan@example.com。
银行卡 6222021234567890123，登录 IP 203.0.113.42。`

function maskMiddle(value: string, front: number, back: number, char: string): string {
  if (value.length <= front + back) return char.repeat(value.length)
  return value.slice(0, front) + char.repeat(value.length - front - back) + value.slice(value.length - back)
}

function maskEmail(value: string, front: number, char: string): string {
  const at = value.indexOf('@')
  const local = value.slice(0, at)
  const domain = value.slice(at)
  const keep = Math.min(front, Math.max(1, local.length - 1))
  return local.slice(0, keep) + char.repeat(Math.max(3, local.length - keep)) + domain
}

function maskIp(value: string, char: string): string {
  const parts = value.split('.')
  return `${parts[0]}.${parts[1]}.${char.repeat(parts[2].length)}.${char.repeat(parts[3].length)}`
}

export default function MaskTool() {
  const [input, setInput] = useState(SAMPLE)
  const [enabled, setEnabled] = useState<Record<Kind, boolean>>({
    phone: true,
    idcard: true,
    email: true,
    bank: true,
    ipv4: false,
  })
  const [front, setFront] = useState('3')
  const [back, setBack] = useState('4')
  const [char, setChar] = useState('*')
  const toast = useToast()

  const { output, counts } = useMemo(() => {
    const frontCount = Math.max(0, Number(front) || 0)
    const backCount = Math.max(0, Number(back) || 0)
    const mark = char.trim() || '*'
    const countsResult: Record<Kind, number> = { phone: 0, idcard: 0, email: 0, bank: 0, ipv4: 0 }
    let result = input

    const order: Kind[] = ['idcard', 'bank', 'email', 'ipv4', 'phone']
    for (const kind of order) {
      if (!enabled[kind]) continue
      result = result.replace(PATTERNS[kind], (match) => {
        countsResult[kind]++
        if (kind === 'email') return maskEmail(match, frontCount, mark)
        if (kind === 'ipv4') return maskIp(match, mark)
        return maskMiddle(match, frontCount, backCount, mark)
      })
    }

    return { output: result, counts: countsResult }
  }, [input, enabled, front, back, char])

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0)

  return (
    <ToolLayout
      title="文本脱敏"
      description="粘贴日志、工单或聊天记录，批量把手机号、身份证、邮箱、银行卡打码；处理全程在浏览器本地"
    >
      <Panel
        title="原始文本"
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
        <TextBox value={input} onChange={setInput} rows={8} placeholder="粘贴包含手机号、身份证、邮箱等内容的文本…" />
      </Panel>

      <Panel title="脱敏规则">
        <div className={styles.kinds}>
          {(Object.keys(KIND_LABEL) as Kind[]).map((kind) => (
            <label key={kind} className={styles.check}>
              <input
                type="checkbox"
                checked={enabled[kind]}
                onChange={(event) => setEnabled((prev) => ({ ...prev, [kind]: event.target.checked }))}
              />
              {KIND_LABEL[kind]}
              {counts[kind] > 0 && <span className={styles.count}>{counts[kind]}</span>}
            </label>
          ))}
        </div>
        <div className={styles.form}>
          <Field label="保留前 N 位">
            <Input type="number" value={front} onChange={setFront} min={0} ariaLabel="保留前 N 位" />
          </Field>
          <Field label="保留后 N 位">
            <Input type="number" value={back} onChange={setBack} min={0} ariaLabel="保留后 N 位" />
          </Field>
          <Field label="替换字符">
            <Input value={char} onChange={setChar} ariaLabel="替换字符" style={{ width: 90 }} />
          </Field>
        </div>
        <p className={styles.note}>邮箱固定保留用户名前 N 位与完整域名；IPv4 固定隐藏后两段。</p>
      </Panel>

      <Panel
        title="脱敏结果"
        action={
          <div className="row">
            <span className={`chip ${total > 0 ? 'chip-ok' : ''}`}>已处理 {total} 处</span>
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制脱敏结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={10} placeholder="脱敏后的文本会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
