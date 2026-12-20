import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Segmented, Field, ResultBox, Button, TextBox, Input, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const BASE32 = /^[A-Z2-7]+$/

function normalizeSecret(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '')
}

export default function OtpauthUriTool() {
  const toast = useToast()
  const [mode, setMode] = useState<'build' | 'parse'>('build')
  const [issuer, setIssuer] = useState('ToolHub')
  const [account, setAccount] = useState('user@example.com')
  const [secret, setSecret] = useState('JBSWY3DPEHPK3PXP')
  const [digits, setDigits] = useState('6')
  const [period, setPeriod] = useState('30')
  const [algorithm, setAlgorithm] = useState('SHA1')
  const [type, setType] = useState('totp')
  const [counter, setCounter] = useState('0')
  const [raw, setRaw] = useState('otpauth://totp/ToolHub:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=ToolHub')

  const normalized = normalizeSecret(secret)

  const uri = useMemo(() => {
    const label = issuer.trim() ? `${encodeURIComponent(issuer.trim())}:${encodeURIComponent(account.trim())}` : encodeURIComponent(account.trim())
    const params = new URLSearchParams()
    params.set('secret', normalized)
    if (issuer.trim()) params.set('issuer', issuer.trim())
    if (type === 'totp') {
      if (algorithm !== 'SHA1') params.set('algorithm', algorithm)
      if (digits !== '6') params.set('digits', digits)
      if (period !== '30') params.set('period', period)
    } else {
      params.set('counter', counter.trim() || '0')
    }
    return `otpauth://${type}/${label}?${params.toString()}`
  }, [issuer, account, normalized, type, algorithm, digits, period, counter])

  const buildIssues = useMemo(() => {
    const list: string[] = []
    if (!normalized) list.push('`secret` 不能为空，应是从服务端拿到的 Base32 密钥')
    else if (!BASE32.test(normalized)) list.push('`secret` 只能包含 A–Z 与 2–7（Base32），不要把 0/O、1/I 混进来')
    if (normalized.length && normalized.length < 16) list.push('密钥长度偏短，TOTP 建议至少 16 个 Base32 字符（80 bit）')
    if (!account.trim()) list.push('缺少账号名，验证器里会显示成空白条目')
    if (issuer.trim() && issuer.includes(':')) list.push('`issuer` 里出现冒号会破坏 label 解析，建议换个分隔符')
    if (type === 'hotp' && !/^\d+$/.test(counter.trim())) list.push('HOTP 的 `counter` 必须是非负整数')
    return list
  }, [normalized, account, issuer, type, counter])

  const parsed = useMemo(() => {
    if (mode !== 'parse') return null
    try {
      const url = new URL(raw.trim())
      if (url.protocol !== 'otpauth:') return { error: '链接必须以 otpauth:// 开头' }
      const kind = url.host
      if (kind !== 'totp' && kind !== 'hotp') return { error: `不支持的类型：${kind}（只支持 totp / hotp）` }
      const label = decodeURIComponent(url.pathname.replace(/^\//, ''))
      const [labelIssuer, labelAccount] = label.includes(':') ? [label.split(':')[0], label.split(':').slice(1).join(':')] : ['', label]
      const params = url.searchParams
      const secretValue = normalizeSecret(params.get('secret') ?? '')
      const warnings: string[] = []
      if (!secretValue) warnings.push('缺少 `secret` 参数')
      else if (!BASE32.test(secretValue)) warnings.push('`secret` 不是合法 Base32')
      const issuerParam = params.get('issuer') ?? ''
      if (labelIssuer && issuerParam && labelIssuer !== issuerParam) warnings.push('label 前缀与 `issuer` 参数不一致，验证器显示哪个因实现而异')
      if (!labelIssuer && !issuerParam) warnings.push('既没有 label 前缀也没有 `issuer` 参数，条目会没有归属')
      const digitsValue = Number(params.get('digits') ?? 6)
      if (![6, 8].includes(digitsValue)) warnings.push('`digits` 通常只能是 6 或 8')
      const periodValue = Number(params.get('period') ?? 30)
      if (periodValue <= 0) warnings.push('`period` 必须大于 0')
      const algo = (params.get('algorithm') ?? 'SHA1').toUpperCase()
      if (!['SHA1', 'SHA256', 'SHA512'].includes(algo)) warnings.push('`algorithm` 只支持 SHA1 / SHA256 / SHA512')
      return {
        kind,
        issuer: issuerParam || labelIssuer,
        account: labelAccount,
        secret: secretValue,
        digits: String(digitsValue),
        period: kind === 'totp' ? String(periodValue) : '-',
        algorithm: algo,
        counter: kind === 'hotp' ? params.get('counter') ?? '0' : '-',
        warnings,
      }
    } catch {
      return { error: '无法解析，请检查链接是否完整（含 ? 与参数）' }
    }
  }, [mode, raw])

  return (
    <ToolLayout
      title="OTP 验证器链接生成"
      description="拼出标准的 otpauth:// 链接交给验证器导入，或反过来拆解别人给的链接看参数"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'build', label: '生成链接' },
            { value: 'parse', label: '解析链接' },
          ]}
        />
      </Panel>

      {mode === 'build' ? (
        <>
          <Panel title="账户信息">
            <div className="grid2">
              <Field label="发行方 (issuer)" hint="显示为验证器里的分组名">
                <Input value={issuer} onChange={setIssuer} placeholder="ToolHub" />
              </Field>
              <Field label="账号">
                <Input value={account} onChange={setAccount} placeholder="user@example.com" />
              </Field>
            </div>
            <Field label="密钥 (Base32)" hint="只允许 A–Z 与 2–7">
              <Input value={secret} onChange={setSecret} placeholder="JBSWY3DPEHPK3PXP" />
            </Field>
            <div className="grid2">
              <Field label="类型">
                <Select
                  value={type}
                  onChange={setType}
                  options={[
                    { value: 'totp', label: 'TOTP（按时间）' },
                    { value: 'hotp', label: 'HOTP（按计数）' },
                  ]}
                />
              </Field>
              {type === 'totp' ? (
                <Field label="算法">
                  <Select
                    value={algorithm}
                    onChange={setAlgorithm}
                    options={[
                      { value: 'SHA1', label: 'SHA1（默认，兼容最好）' },
                      { value: 'SHA256', label: 'SHA256' },
                      { value: 'SHA512', label: 'SHA512' },
                    ]}
                  />
                </Field>
              ) : (
                <Field label="计数器">
                  <Input value={counter} onChange={setCounter} type="number" min={0} />
                </Field>
              )}
            </div>
            {type === 'totp' && (
              <div className="grid2">
                <Field label="位数">
                  <Select
                    value={digits}
                    onChange={setDigits}
                    options={[
                      { value: '6', label: '6 位（默认）' },
                      { value: '8', label: '8 位' },
                    ]}
                  />
                </Field>
                <Field label="周期（秒）">
                  <Select
                    value={period}
                    onChange={setPeriod}
                    options={[
                      { value: '30', label: '30 秒（默认）' },
                      { value: '60', label: '60 秒' },
                    ]}
                  />
                </Field>
              </div>
            )}
          </Panel>

          <Panel title="otpauth 链接">
            <ResultBox value={uri} rows={4} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(uri)
                  toast(ok ? '已复制链接' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制链接
              </Button>
            </div>
            <div className="faint" style={{ marginTop: 8, fontSize: 12 }}>
              规范化后的密钥：<span className="mono">{normalized || '（空）'}</span>
            </div>
          </Panel>

          <Panel
            title="参数检查"
            action={<span className={`chip ${buildIssues.length ? '' : 'chip-ok'}`}>{buildIssues.length ? `${buildIssues.length} 条提醒` : '参数正常'}</span>}
          >
            {buildIssues.length === 0 ? (
              <div className="faint" style={{ fontSize: 13 }}>链接可直接导入验证器，或转成二维码给手机扫。</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
                {buildIssues.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <>
          <Panel title="粘贴链接">
            <TextBox value={raw} onChange={setRaw} rows={5} placeholder="otpauth://totp/..." />
          </Panel>
          <Panel title="解析结果" action={parsed && 'error' in parsed ? <span className="chip" style={{ color: 'var(--danger)' }}>解析失败</span> : <span className="chip chip-ok">已解析</span>}>
            {parsed && 'error' in parsed ? (
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>{parsed.error}</div>
            ) : parsed ? (
              <>
                <table className="data-table">
                  <tbody>
                    <tr>
                      <th>类型</th>
                      <td>{parsed.kind.toUpperCase()}</td>
                      <th>发行方</th>
                      <td>{parsed.issuer || '（未设置）'}</td>
                    </tr>
                    <tr>
                      <th>账号</th>
                      <td>{parsed.account}</td>
                      <th>算法</th>
                      <td>{parsed.algorithm}</td>
                    </tr>
                    <tr>
                      <th>位数</th>
                      <td>{parsed.digits}</td>
                      <th>{parsed.kind === 'totp' ? '周期（秒）' : '计数器'}</th>
                      <td>{parsed.kind === 'totp' ? parsed.period : parsed.counter}</td>
                    </tr>
                    <tr>
                      <th>密钥</th>
                      <td className="mono" colSpan={3}>{parsed.secret || '（缺失）'}</td>
                    </tr>
                  </tbody>
                </table>
                {parsed.warnings.length > 0 && (
                  <ul style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
                    {parsed.warnings.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : null}
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>链接里只有密钥，生成后请当作密码对待，不要贴在公开文档或截图里。</li>
          <li>label 格式为 `发行方:账号`，两侧都要 URL 编码；只写账号时验证器无法自动分组。</li>
          <li>本工具只拼装与解析参数，不计算 6 位验证码；动态码计算见「TOTP 动态验证码」工具。</li>
          <li>手机端扫二维码更方便，可用任意二维码工具把这条链接转成码。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
