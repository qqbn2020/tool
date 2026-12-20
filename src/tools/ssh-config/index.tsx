import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, ResultBox, Button, Input, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

export default function SshConfigTool() {
  const toast = useToast()
  const [alias, setAlias] = useState('prod')
  const [hostname, setHostname] = useState('10.0.0.12')
  const [user, setUser] = useState('deploy')
  const [port, setPort] = useState('22')
  const [identity, setIdentity] = useState('~/.ssh/id_ed25519')
  const [jump, setJump] = useState('')
  const [forward, setForward] = useState('')
  const [keepalive, setKeepalive] = useState('yes')
  const [agentFwd, setAgentFwd] = useState('yes')

  const output = useMemo(() => {
    const lines = [`Host ${alias || 'prod'}`, `    HostName ${hostname || '10.0.0.12'}`, `    User ${user || 'root'}`, `    Port ${port || '22'}`]
    if (identity.trim()) lines.push(`    IdentityFile ${identity.trim()}`)
    lines.push('    IdentitiesOnly yes')
    if (jump.trim()) lines.push(`    ProxyJump ${jump.trim()}`)
    if (forward.trim()) {
      for (const rule of forward.split('\n').map(line => line.trim()).filter(Boolean)) {
        const [l, r, rh] = rule.split(/\s+/)
        if (!r) continue
        lines.push(`    LocalForward ${l} ${rh ? `${r}:${rh}` : r}`)
      }
    }
    if (keepalive === 'yes') lines.push('    ServerAliveInterval 30', '    ServerAliveCountMax 3')
    if (agentFwd === 'yes') lines.push('    ForwardAgent yes')
    lines.push('    StrictHostKeyChecking accept-new', '    AddKeysToAgent yes', '    Compression no')
    return lines.join('\n')
  }, [alias, hostname, user, port, identity, jump, forward, keepalive, agentFwd])

  const usage = useMemo(
    () =>
      [
        `# 保存到 ~/.ssh/config 后：`,
        `ssh ${alias || 'prod'}`,
        '',
        '# 首次生成密钥（ed25519 更短更快）',
        'ssh-keygen -t ed25519 -C "you@example.com"',
        'ssh-copy-id -i ~/.ssh/id_ed25519.pub ' + (user || 'root') + '@' + (hostname || '10.0.0.12'),
        '',
        '# 排查',
        'ssh -v ' + (alias || 'prod'),
      ].join('\n'),
    [alias, user, hostname]
  )

  return (
    <ToolLayout
      title="SSH config 生成"
      description="给一台机器写好别名、密钥、端口与跳板机，之后 ssh 一个词就登录，不用记 IP 和参数"
    >
      <Panel title="主机">
        <div className="grid2">
          <Field label="别名 Host" hint="命令行里直接 ssh 这个名字">
            <Input value={alias} onChange={setAlias} placeholder="prod" />
          </Field>
          <Field label="HostName">
            <Input value={hostname} onChange={setHostname} placeholder="10.0.0.12" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="User">
            <Input value={user} onChange={setUser} placeholder="deploy" />
          </Field>
          <Field label="Port">
            <Input value={port} onChange={setPort} type="number" min={1} max={65535} />
          </Field>
        </div>
        <Field label="私钥文件" hint="留空则用 ssh-agent 里的默认密钥">
          <Input value={identity} onChange={setIdentity} placeholder="~/.ssh/id_ed25519" />
        </Field>
        <div className="grid2">
          <Field label="跳板机 ProxyJump" hint="形如 bastion 或 user@host:port">
            <Input value={jump} onChange={setJump} placeholder="bastion" />
          </Field>
          <Field label="转发 agent">
            <Select value={agentFwd} onChange={setAgentFwd} options={[{ value: 'yes', label: '是（可再跳转）' }, { value: 'no', label: '否（更安全）' }]} />
          </Field>
        </div>
        <Field label="端口转发" hint="每行「本地端口 目标主机 目标端口」，如 3306 db.internal 3306">
          <Input value={forward} onChange={setForward} placeholder="3306 db.internal 3306" />
        </Field>
        <Field label="保活">
          <Select value={keepalive} onChange={setKeepalive} options={[{ value: 'yes', label: '开启（30s 心跳）' }, { value: 'no', label: '关闭' }]} />
        </Field>
      </Panel>

      <Panel title="~/.ssh/config">
        <ResultBox value={output} rows={16} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制配置
          </Button>
        </div>
      </Panel>

      <Panel title="使用方式">
        <ResultBox value={usage} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`~/.ssh/config` 权限必须是 600，否则 OpenSSH 会直接忽略该文件。</li>
          <li>`IdentitiesOnly yes` 防止一次性把 agent 里所有密钥都试一遍，避免服务器因尝试次数过多拒绝连接。</li>
          <li>`ServerAliveInterval` 是客户端心跳，长时间挂着不掉线；服务器侧对应的是 `ClientAliveInterval`。</li>
          <li>跳板机推荐 `ProxyJump`（即 `ssh -J`），比旧的 `ProxyCommand nc` 写法更简单也更快。</li>
          <li>`Host *` 段要放在文件最后，后面的规则会覆盖前面的同名参数。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
