import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const lines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

export default function DockerRunGenTool() {
  const [image, setImage] = useState('nginx:alpine')
  const [name, setName] = useState('web')
  const [ports, setPorts] = useState('8080:80')
  const [volumes, setVolumes] = useState('/data/www:/usr/share/nginx/html:ro')
  const [envs, setEnv] = useState('TZ=Asia/Shanghai')
  const [restart, setRestart] = useState('unless-stopped')
  const [network, setNetwork] = useState('')
  const [command, setCommand] = useState('')
  const [extra, setExtra] = useState<'detach' | 'foreground'>('detach')
  const [rm, setRm] = useState(false)
  const toast = useToast()

  const result = useMemo(() => {
    const parts: string[] = ['docker run']
    if (extra === 'detach') parts.push('-d')
    if (rm) parts.push('--rm')
    if (name.trim()) parts.push(`--name ${name.trim()}`)
    if (restart !== 'no') parts.push(`--restart ${restart}`)
    if (network.trim()) parts.push(`--network ${network.trim()}`)
    for (const port of lines(ports)) parts.push(`-p ${port}`)
    for (const volume of lines(volumes)) parts.push(`-v ${volume}`)
    for (const env of lines(envs)) parts.push(`-e ${env}`)
    parts.push(image.trim() || 'nginx:alpine')
    if (command.trim()) parts.push(command.trim())
    const oneLine = parts.join(' ')
    const pretty = oneLine.replace(/ (?=-[pev] )/g, ' \\\n  ')
    return { oneLine, pretty }
  }, [image, name, ports, volumes, envs, restart, network, command, extra, rm])

  return (
    <ToolLayout description="填好镜像与参数，生成可粘贴执行的 docker run 命令；端口、挂载与环境变量每行一条。">
      <Panel title="基础">
        <div className="grid2">
          <Field label="镜像">
            <Input value={image} onChange={setImage} placeholder="nginx:alpine" />
          </Field>
          <Field label="容器名">
            <Input value={name} onChange={setName} placeholder="web" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="重启策略">
            <Select
              value={restart}
              onChange={setRestart}
              options={[
                { value: 'no', label: '不自动重启' },
                { value: 'always', label: 'always' },
                { value: 'unless-stopped', label: 'unless-stopped' },
                { value: 'on-failure', label: 'on-failure' },
              ]}
            />
          </Field>
          <Field label="网络" hint="留空则不指定">
            <Input value={network} onChange={setNetwork} placeholder="bridge / host / app-net" />
          </Field>
        </div>
        <Field label="运行方式">
          <Segmented
            value={extra}
            onChange={value => setExtra(value as 'detach' | 'foreground')}
            options={[
              { value: 'detach', label: '后台 -d' },
              { value: 'foreground', label: '前台（看日志）' },
            ]}
          />
        </Field>
        <label className="chip" style={{ cursor: 'pointer', marginTop: 12 }}>
          <input type="checkbox" checked={rm} onChange={event => setRm(event.target.checked)} style={{ marginRight: 6 }} />
          退出后自动删除容器 --rm
        </label>
      </Panel>

      <Panel title="映射与变量">
        <Field label="端口映射" hint="每行一条，如 8080:80 或 127.0.0.1:5432:5432">
          <TextBox value={ports} onChange={setPorts} rows={3} />
        </Field>
        <Field label="目录挂载" hint="每行一条，如 /data:/app 或 /data:/app:ro">
          <TextBox value={volumes} onChange={setVolumes} rows={3} />
        </Field>
        <Field label="环境变量" hint="每行一条 KEY=VALUE">
          <TextBox value={envs} onChange={setEnv} rows={3} />
        </Field>
        <Field label="覆盖启动命令" hint="可留空">
          <Input value={command} onChange={setCommand} placeholder="sh -c 'echo hello'" />
        </Field>
      </Panel>

      <Panel
        title="命令"
        action={
          <Button
            onClick={() => {
              void copyText(result.oneLine)
              toast('已复制命令', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.pretty} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>一行版（复制按钮复制的是这一版）：</div>
        <ResultBox value={result.oneLine} rows={3} />
      </Panel>
    </ToolLayout>
  )
}
