import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const RULES: { name: string; length: number; pattern: RegExp; note: string }[] = [
  { name: 'CRC32', length: 8, pattern: /^[0-9a-fA-F]{8}$/, note: '8 位十六进制，校验用，不能当密码哈希' },
  { name: 'MySQL 4.1+ 密码', length: 41, pattern: /^\*[0-9A-F]{40}$/, note: '星号 + 大写 SHA1(SHA1(pwd))' },
  { name: 'MD5 / NTLM / MD5-Crypt', length: 32, pattern: /^[0-9a-fA-F]{32}$/, note: '最常见；加盐与否看上下文，NTLM 为大写' },
  { name: 'SHA-1 / MySQL 4.0', length: 40, pattern: /^[0-9a-fA-F]{40}$/, note: 'SHA-1 已不适合密码存储' },
  { name: 'SHA-224', length: 56, pattern: /^[0-9a-fA-F]{56}$/, note: '较少见，多用于完整性校验' },
  { name: 'SHA-256 / SHA3-256 / BLAKE2s', length: 64, pattern: /^[0-9a-fA-F]{64}$/, note: '主流完整性校验；是否加盐需看实现' },
  { name: 'SHA-384', length: 96, pattern: /^[0-9a-fA-F]{96}$/, note: 'SHA-512 截断族' },
  { name: 'SHA-512 / Whirlpool', length: 128, pattern: /^[0-9a-fA-F]{128}$/, note: '长哈希，常用于文件校验' },
  { name: 'bcrypt', length: 60, pattern: /^\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}$/, note: '带盐与成本因子，适合密码存储' },
  { name: 'SHA-512 Crypt', length: 106, pattern: /^\$6\$[./A-Za-z0-9]{1,16}\$[./A-Za-z0-9]{86}$/, note: 'Linux /etc/shadow 常见格式' },
  { name: 'Argon2', length: 0, pattern: /^\$argon2(id|i|d)\$/, note: '现代密码哈希首选（有内存成本）' },
  { name: 'scrypt', length: 0, pattern: /^\$scrypt\$/, note: '带参数与盐的现代格式' },
  { name: 'JWT', length: 0, pattern: /^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\./, note: '不是哈希，是签名令牌' },
  { name: 'MD5-Crypt', length: 34, pattern: /^\$1\$[./A-Za-z0-9]{8}\$[./A-Za-z0-9]{22}$/, note: '老式 Unix 密码格式' },
]

export default function HashIdentifyTool() {
  const [input, setInput] = useState('5d41402abc4b2a76b9719d911017c592')

  const out = useMemo(() => {
    const value = input.trim()
    if (!value) return { matches: [] as typeof RULES, charset: '—', entropy: 0, text: '' }
    const matches = RULES.filter((rule) => rule.pattern.test(value))
    const hex = /^[0-9a-fA-F]+$/.test(value)
    const base64 = /^[A-Za-z0-9+/=]+$/.test(value)
    const charset = hex ? '十六进制' : base64 ? 'Base64 字符集' : '混合 / 带符号（phc 格式）'
    const pool = hex ? 16 : base64 ? 64 : 90
    const entropy = value.length * Math.log2(pool)
    const text = `长度 ${value.length}　字符集 ${charset}
理论熵 ≈ ${entropy.toFixed(1)} bit（按字符池 ${pool} 估算）

可能类型：
${matches.length ? matches.map((rule) => `  · ${rule.name} — ${rule.note}`).join('\n') : '  （未匹配到常见格式，可能是加盐后的私有格式或截断哈希）'}`
    return { matches, charset, entropy, text }
  }, [input])

  return (
    <ToolLayout title="哈希类型识别" description="长度和字符集能排掉绝大多数可能：32 位十六进制不是 MD5 就是 NTLM，带 $2b$ 前缀的一定是 bcrypt">
      <Panel title="哈希值">
        <Field label="粘贴哈希" hint="不会上传，纯本地匹配">
          <Input value={input} onChange={setInput} ariaLabel="哈希" style={{ minWidth: 520 }} />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <div className="chip mono">{input.trim().length} 字符</div>
          <div className="chip mono">{out.charset}</div>
          <div className="chip mono">熵 ≈ {out.entropy.toFixed(0)} bit</div>
        </div>
      </Panel>

      <Panel title="可能类型">
        {out.matches.length === 0 ? (
          <p className="faint">未匹配到常见格式：可能是加盐 / 加 pepper 的私有格式、Base64 编码后的哈希，或根本不是哈希。</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>类型</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {out.matches.map((rule) => (
                <tr key={rule.name}>
                  <td className="mono" style={{ fontWeight: 600 }}>{rule.name}</td>
                  <td>{rule.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="明细">
        <ResultBox value={out.text || '—'} rows={10} />
      </Panel>

      <Panel title="长度速查">
        <table className="data-table">
          <tbody>
            <tr><td className="mono" style={{ width: 120 }}>8</td><td>CRC32</td></tr>
            <tr><td className="mono">32</td><td>MD5 / NTLM</td></tr>
            <tr><td className="mono">40</td><td>SHA-1 / MySQL 4.0</td></tr>
            <tr><td className="mono">56</td><td>SHA-224</td></tr>
            <tr><td className="mono">64</td><td>SHA-256 / SHA3-256 / BLAKE2s</td></tr>
            <tr><td className="mono">96</td><td>SHA-384</td></tr>
            <tr><td className="mono">128</td><td>SHA-512 / Whirlpool</td></tr>
            <tr><td className="mono">60</td><td>bcrypt（$2a$ / $2b$ / $2y$）</td></tr>
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          识别只能猜格式，不能证明内容；MD5 / SHA-1 存的密码请尽快迁移到 bcrypt / Argon2，并强制用户改密。
        </p>
      </Panel>
    </ToolLayout>
  )
}
