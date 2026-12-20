import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function Pm2ConfigTool() {
  const toast = useToast()
  const [appName, setAppName] = useState('toolhub')
  const [script, setScript] = useState('./server.js')
  const [instances, setInstances] = useState('max')
  const [mode, setMode] = useState('cluster')
  const [watch, setWatch] = useState('no')
  const [memory, setMemory] = useState('512M')
  const [port, setPort] = useState('3000')
  const [envText, setEnvText] = useState('NODE_ENV=production\nTZ=Asia/Shanghai')

  const envLines = useMemo(
    () =>
      envText
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const index = line.indexOf('=')
          const key = index === -1 ? line : line.slice(0, index)
          const value = index === -1 ? '' : line.slice(index + 1)
          return `      ${key.trim()}: '${value.trim()}',`
        })
        .join('\n'),
    [envText]
  )

  const output = useMemo(() => {
    const isCluster = mode === 'cluster'
    return [
      '// ecosystem.config.cjs',
      'module.exports = {',
      '  apps: [',
      '    {',
      `      name: '${appName}',`,
      `      script: '${script}',`,
      isCluster ? `      instances: ${/^\d+$/.test(instances) ? instances : `'${instances}'`},` : '      instances: 1,',
      `      exec_mode: '${isCluster ? 'cluster' : 'fork'}',`,
      `      watch: ${watch === 'yes' ? 'true' : 'false'},`,
      watch === 'yes' ? `      ignore_watch: ['node_modules', 'logs', '.git', 'dist'],` : null,
      `      max_memory_restart: '${memory}',`,
      "      autorestart: true,",
      "      restart_delay: 2000,",
      "      max_restarts: 10,",
      "      kill_timeout: 5000,",
      `      error_file: './logs/${appName}-error.log',`,
      `      out_file: './logs/${appName}-out.log',`,
      "      merge_logs: true,",
      "      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',",
      '      env: {',
      `        PORT: ${port || '3000'},`,
      envLines || '        NODE_ENV: \'production\',',
      '      },',
      '    },',
      '  ],',
      '}',
    ]
      .filter(line => line !== null)
      .join('\n')
  }, [appName, script, instances, mode, watch, memory, port, envLines])

  const commands = useMemo(
    () =>
      [
        'mkdir -p logs',
        'pm2 start ecosystem.config.cjs',
        'pm2 save',
        'pm2 startup            # 按提示复制执行输出的命令，开机自启',
        'pm2 logs ' + appName + ' --lines 100',
        'pm2 reload ' + appName + '   # 零停机重载（cluster 模式有效）',
        'pm2 monit',
      ].join('\n'),
    [appName]
  )

  return (
    <ToolLayout
      title="PM2 配置生成"
      description="生成 ecosystem.config.cjs 与上线命令，cluster 模式吃满多核，顺带配好日志与内存重启"
    >
      <Panel title="应用">
        <div className="grid2">
          <Field label="应用名">
            <Input value={appName} onChange={setAppName} placeholder="toolhub" />
          </Field>
          <Field label="入口文件" hint="相对 ecosystem 文件所在目录">
            <Input value={script} onChange={setScript} placeholder="./server.js" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="运行模式">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'cluster', label: 'cluster（多进程，推荐 Web 服务）' },
                { value: 'fork', label: 'fork（单进程）' },
              ]}
            />
          </Field>
          <Field label="实例数" hint="max 表示按 CPU 核数">
            <Input value={instances} onChange={setInstances} placeholder="max" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="内存上限重启">
            <Input value={memory} onChange={setMemory} placeholder="512M" />
          </Field>
          <Field label="端口">
            <Input value={port} onChange={setPort} type="number" min={1} max={65535} />
          </Field>
        </div>
        <Field label="文件监听" hint="生产环境建议关闭，开发用 nodemon 更省事">
          <Select value={watch} onChange={setWatch} options={[{ value: 'no', label: '关闭' }, { value: 'yes', label: '开启' }]} />
        </Field>
        <Field label="环境变量" hint="每行 KEY=VALUE">
          <TextBox value={envText} onChange={setEnvText} rows={5} />
        </Field>
      </Panel>

      <Panel title="ecosystem.config.cjs">
        <ResultBox value={output} rows={26} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制配置
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(commands)
              toast(ok ? '已复制命令' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制命令
          </Button>
        </div>
      </Panel>

      <Panel title="上线命令">
        <ResultBox value={commands} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`exec_mode: 'cluster'` 只有在 `instances` 大于 1 时才有意义，单核小机器用 fork 即可。</li>
          <li>cluster 模式要求应用无状态：会话放 Redis，上传放对象存储，否则多进程之间数据不共享。</li>
          <li>`max_memory_restart` 是内存泄漏的兜底，不是解决方案；频繁触发要去看 heap 快照。</li>
          <li>`pm2 reload` 逐个替换进程实现零停机，`pm2 restart` 会全部重启造成短暂不可用。</li>
          <li>用 `pm2 save` 保存进程列表，配合 `pm2 startup` 才能开机自启。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
