import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function PasswordPolicyTool() {
  const [minLength, setMinLength] = useState('12')
  const [upper, setUpper] = useState<'on' | 'off'>('on')
  const [digit, setDigit] = useState<'on' | 'off'>('on')
  const [symbol, setSymbol] = useState<'on' | 'off'>('on')
  const [noRepeat, setNoRepeat] = useState<'on' | 'off'>('on')
  const [noCommon, setNoCommon] = useState<'on' | 'off'>('on')
  const [password, setPassword] = useState('Toolhub@2026!')
  const toast = useToast()

  const min = Math.max(6, Math.min(64, Number(minLength) || 12))

  const regex = useMemo(() => {
    const parts: string[] = [`(?=.*[a-z])`]
    if (upper === 'on') parts.push('(?=.*[A-Z])')
    if (digit === 'on') parts.push('(?=.*\\d)')
    if (symbol === 'on') parts.push('(?=.*[^A-Za-z0-9])')
    if (noRepeat === 'on') parts.push('(?!.*(.)\\1{2})')
    return `^${parts.join('')}.{${min},}$`
  }, [upper, digit, symbol, noRepeat, min])

  const checks = useMemo(() => {
    const list: Array<{ label: string; pass: boolean; hint: string }> = []
    list.push({ label: `长度至少 ${min}`, pass: password.length >= min, hint: `当前 ${password.length} 位` })
    list.push({ label: '包含小写字母', pass: /[a-z]/.test(password), hint: 'a-z' })
    if (upper === 'on') list.push({ label: '包含大写字母', pass: /[A-Z]/.test(password), hint: 'A-Z' })
    if (digit === 'on') list.push({ label: '包含数字', pass: /\d/.test(password), hint: '0-9' })
    if (symbol === 'on') list.push({ label: '包含符号', pass: /[^A-Za-z0-9]/.test(password), hint: '!@#$% 等' })
    if (noRepeat === 'on') list.push({ label: '无连续 3 个相同字符', pass: !/(.)\1{2}/.test(password), hint: '如 aaa、111' })
    if (noCommon === 'on') {
      const common = ['password', '123456', 'qwerty', 'admin', 'letmein', 'iloveyou']
      list.push({
        label: '不含常见弱口令',
        pass: !common.some(word => password.toLowerCase().includes(word)),
        hint: 'password / 123456 / qwerty 等',
      })
    }
    return list
  }, [password, min, upper, digit, symbol, noRepeat, noCommon])

  const passed = checks.filter(item => item.pass).length
  const allPass = passed === checks.length

  const policyText = useMemo(() => {
    const lines: string[] = []
    lines.push('口令策略：')
    lines.push(`- 长度不少于 ${min} 个字符`)
    lines.push('- 至少包含 1 个小写字母')
    if (upper === 'on') lines.push('- 至少包含 1 个大写字母')
    if (digit === 'on') lines.push('- 至少包含 1 个数字')
    if (symbol === 'on') lines.push('- 至少包含 1 个符号（非字母数字）')
    if (noRepeat === 'on') lines.push('- 不允许出现连续 3 个相同字符')
    if (noCommon === 'on') lines.push('- 不允许包含常见弱口令片段')
    lines.push('')
    lines.push(`校验正则：${regex}`)
    lines.push('')
    lines.push('前端提示文案：密码需至少 ' + min + ' 位，并包含' + [upper === 'on' ? '大写字母' : '', digit === 'on' ? '数字' : '', symbol === 'on' ? '符号' : ''].filter(Boolean).join('、') + '。')
    return lines.join('\n')
  }, [min, upper, digit, symbol, noRepeat, noCommon, regex])

  return (
    <ToolLayout
      title="口令策略生成与校验"
      description="勾选规则生成策略说明与前端校验正则，同时逐条校验给定密码。所有判断都在浏览器完成，密码不会离开本机。"
    >
      <Panel title="规则">
        <div className="grid2">
          <Field label="最小长度">
            <Input value={minLength} onChange={setMinLength} type="number" min={6} max={64} ariaLabel="最小长度" />
          </Field>
          <Field label="必须含大写">
            <Segmented
              value={upper}
              onChange={value => setUpper(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '要求' },
                { value: 'off', label: '不要求' },
              ]}
            />
          </Field>
          <Field label="必须含数字">
            <Segmented
              value={digit}
              onChange={value => setDigit(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '要求' },
                { value: 'off', label: '不要求' },
              ]}
            />
          </Field>
          <Field label="必须含符号">
            <Segmented
              value={symbol}
              onChange={value => setSymbol(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '要求' },
                { value: 'off', label: '不要求' },
              ]}
            />
          </Field>
          <Field label="禁止连续重复">
            <Segmented
              value={noRepeat}
              onChange={value => setNoRepeat(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '禁止' },
                { value: 'off', label: '允许' },
              ]}
            />
          </Field>
          <Field label="禁止常见弱口令">
            <Segmented
              value={noCommon}
              onChange={value => setNoCommon(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '禁止' },
                { value: 'off', label: '允许' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="校验密码">
        <Field label="待校验的密码">
          <Input value={password} onChange={setPassword} placeholder="输入密码" />
        </Field>
        <div style={{ marginTop: 8, marginBottom: 8 }}>
          <span className={allPass ? 'chip chip-ok' : 'chip'} style={allPass ? undefined : { color: 'var(--danger)' }}>
            {allPass ? '全部通过' : `${passed} / ${checks.length} 通过`}
          </span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>规则</th>
              <th>结果</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {checks.map(item => (
              <tr key={item.label}>
                <td>{item.label}</td>
                <td style={{ color: item.pass ? 'var(--success)' : 'var(--danger)' }}>{item.pass ? '通过' : '未通过'}</td>
                <td className="faint">{item.hint}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="策略文档"
        action={
          <Button
            onClick={() => {
              void copyText(policyText)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={policyText} rows={14} />
        <div className="faint" style={{ marginTop: 8 }}>
          正则用于前端即时提示，服务端仍必须独立校验，前端规则可被绕过。
        </div>
      </Panel>
    </ToolLayout>
  )
}
