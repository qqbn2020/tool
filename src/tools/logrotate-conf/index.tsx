import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function LogrotateConfTool() {
  const toast = useToast()
  const [path, setPath] = useState('/var/log/nginx/*.log')
  const [freq, setFreq] = useState('daily')
  const [rotate, setRotate] = useState('14')
  const [compress, setCompress] = useState('yes')
  const [delay, setDelay] = useState('yes')
  const [missing, setMissing] = useState('yes')
  const [notifempty, setNotifempty] = useState('yes')
  const [maxsize, setMaxsize] = useState('100M')
  const [post, setPost] = useState('nginx')
  const [owner, setOwner] = useState('www-data www-data')

  const output = useMemo(() => {
    const lines = [
      `${path} {`,
      `    ${freq}`,
      `    rotate ${rotate || '14'}`,
      `    maxsize ${maxsize || '100M'}`,
      compress === 'yes' ? '    compress' : '    nocompress',
      compress === 'yes' && delay === 'yes' ? '    delaycompress' : null,
      missing === 'yes' ? '    missingok' : '    nomissingok',
      notifempty === 'yes' ? '    notifempty' : '    ifempty',
      '    copytruncate_placeholder',
      `    create 0640 ${owner || 'www-data www-data'}`,
      '    dateext',
      '    dateformat -%Y%m%d-%s',
    ].filter(line => line !== null) as string[]
    if (post === 'nginx') {
      lines.push(
        '    sharedscripts',
        '    postrotate',
        '        [ -f /var/run/nginx.pid ] && kill -USR1 $(cat /var/run/nginx.pid)',
        '    endscript'
      )
    } else if (post === 'php') {
      lines.push('    sharedscripts', '    postrotate', '        systemctl reload php8.3-fpm > /dev/null 2>&1 || true', '    endscript')
    } else if (post === 'supervisor') {
      lines.push('    copytruncate')
    }
    lines.push('}')
    return lines
      .join('\n')
      .replace(/\n {4}copytruncate_placeholder\n/, '\n')
  }, [path, freq, rotate, compress, delay, missing, notifempty, maxsize, post, owner])

  const commands = useMemo(
    () =>
      [
        'sudo logrotate -d /etc/logrotate.d/custom   # 演练，不实际切割',
        'sudo logrotate -f /etc/logrotate.d/custom   # 强制执行一次',
        'sudo cat /var/lib/logrotate/status | head',
        'ls -lh ' + (path.includes('*') ? path.replace(/\*\.\w+$/, '') : ''),
      ].join('\n'),
    [path]
  )

  return (
    <ToolLayout
      title="logrotate 配置"
      description="按日志路径生成 /etc/logrotate.d 配置：按天或按大小切割、压缩、保留 N 份并重载服务"
    >
      <Panel title="日志与策略">
        <Field label="日志路径" hint="支持通配符，多路径用空格分隔">
          <Input value={path} onChange={setPath} placeholder="/var/log/nginx/*.log" />
        </Field>
        <div className="grid2">
          <Field label="切割周期">
            <Select
              value={freq}
              onChange={setFreq}
              options={[
                { value: 'daily', label: '每天 daily' },
                { value: 'weekly', label: '每周 weekly' },
                { value: 'monthly', label: '每月 monthly' },
                { value: 'hourly', label: '每小时 hourly' },
              ]}
            />
          </Field>
          <Field label="保留份数">
            <Input value={rotate} onChange={setRotate} type="number" min={1} max={365} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="超过即切" hint="周期之外的体积兜底">
            <Input value={maxsize} onChange={setMaxsize} placeholder="100M" />
          </Field>
          <Field label="新文件归属" hint="用户 组">
            <Input value={owner} onChange={setOwner} placeholder="www-data www-data" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="压缩">
            <Select value={compress} onChange={setCompress} options={[{ value: 'yes', label: 'gzip 压缩' }, { value: 'no', label: '不压缩' }]} />
          </Field>
          <Field label="延迟一轮再压缩" hint="避免刚切完就压导致写入失败">
            <Select value={delay} onChange={setDelay} options={[{ value: 'yes', label: '开启' }, { value: 'no', label: '关闭' }]} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="文件不存在">
            <Select value={missing} onChange={setMissing} options={[{ value: 'yes', label: '忽略 missingok' }, { value: 'no', label: '报错' }]} />
          </Field>
          <Field label="空文件">
            <Select value={notifempty} onChange={setNotifempty} options={[{ value: 'yes', label: '跳过 notifempty' }, { value: 'no', label: '也切割' }]} />
          </Field>
        </div>
        <Field label="切割后动作">
          <Select
            value={post}
            onChange={setPost}
            options={[
              { value: 'nginx', label: 'Nginx：发 USR1 重新打开日志' },
              { value: 'php', label: 'PHP-FPM：reload 服务' },
              { value: 'supervisor', label: 'Supervisor/自建程序：copytruncate' },
              { value: 'none', label: '不做事' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="配置">
        <ResultBox value={output} rows={20} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="验证命令">
        <ResultBox value={commands} rows={5} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`-d` 是 dry-run，改完配置先演练一遍看路径与规则是否符合预期，再 `-f` 强制跑一次。</li>
          <li>Nginx 必须发 `USR1` 让它重新打开日志文件，否则会继续写已改名的旧文件，新文件一直是空的。</li>
          <li>不能给正在写的程序发信号时，用 `copytruncate`：先复制再清空，缺点是清空瞬间可能丢几行日志。</li>
          <li>`delaycompress` 让最新一份保持未压缩，方便 `tail -f` 与排查刚发生的问题。</li>
          <li>logrotate 默认由 cron.daily 触发，`hourly` 需要额外配置 systemd timer。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
