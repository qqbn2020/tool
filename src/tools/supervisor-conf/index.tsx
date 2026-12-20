import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function SupervisorConfTool() {
  const toast = useToast()
  const [program, setProgram] = useState('toolhub-queue')
  const [command, setCommand] = useState('php artisan queue:work --sleep=3 --tries=3')
  const [directory, setDirectory] = useState('/var/www/toolhub')
  const [user, setUser] = useState('www-data')
  const [procs, setProcs] = useState('4')
  const [autostart, setAutostart] = useState('true')
  const [stopwait, setStopwait] = useState('30')
  const [envText, setEnvText] = useState('APP_ENV=production')

  const output = useMemo(() => {
    const lines = [
      `[program:${program}]`,
      `command=${command}`,
      `directory=${directory}`,
      `user=${user}`,
      `numprocs=${procs || '1'}`,
      'process_name=%(program_name)s_%(process_num)02d',
      `autostart=${autostart}`,
      'autorestart=true',
      'startsecs=3',
      'startretries=5',
      `stopwaitsecs=${stopwait || '30'}`,
      'stopsignal=TERM',
      "stopasgroup=true",
      "killasgroup=true",
      'redirect_stderr=true',
      `stdout_logfile=/var/log/supervisor/${program}.log`,
      'stdout_logfile_maxbytes=20MB',
      'stdout_logfile_backups=5',
      'stdout_capture_maxbytes=0',
      'stdout_events_enabled=false',
      'environment=' + (envText.trim() ? envText.trim().split('\n').map(line => line.trim()).filter(Boolean).map(line => `"${line}"`).join(',') : '"APP_ENV=production"'),
    ]
    return lines.join('\n')
  }, [program, command, directory, user, procs, autostart, stopwait, envText])

  const commands = useMemo(
    () =>
      [
        '# 配置放到 /etc/supervisor/conf.d/ 下',
        `sudo tee /etc/supervisor/conf.d/${program}.conf > /dev/null <<'EOF'`,
        output,
        'EOF',
        '',
        'supervisorctl reread',
        'supervisorctl update',
        `supervisorctl status ${program}`,
        `supervisorctl restart ${program}:*`,
        `tail -f /var/log/supervisor/${program}.log`,
      ].join('\n'),
    [program, output]
  )

  return (
    <ToolLayout
      title="Supervisor 配置"
      description="生成 /etc/supervisor/conf.d/*.conf，守护队列进程与常驻脚本，附 reread/update 命令"
    >
      <Panel title="程序">
        <div className="grid2">
          <Field label="program 名称" hint="同一程序多进程共用，会加 _00 后缀">
            <Input value={program} onChange={setProgram} placeholder="toolhub-queue" />
          </Field>
          <Field label="运行用户">
            <Input value={user} onChange={setUser} placeholder="www-data" />
          </Field>
        </div>
        <Field label="启动命令">
          <Input value={command} onChange={setCommand} placeholder="php artisan queue:work" />
        </Field>
        <div className="grid2">
          <Field label="工作目录">
            <Input value={directory} onChange={setDirectory} placeholder="/var/www/toolhub" />
          </Field>
          <Field label="进程数" hint="队列建议等于并发处理能力">
            <Input value={procs} onChange={setProcs} type="number" min={1} max={64} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="开机自启">
            <Select
              value={autostart}
              onChange={setAutostart}
              options={[
                { value: 'true', label: 'true' },
                { value: 'false', label: 'false' },
              ]}
            />
          </Field>
          <Field label="停止等待秒数">
            <Input value={stopwait} onChange={setStopwait} type="number" min={1} max={300} />
          </Field>
        </div>
        <Field label="环境变量" hint="每行 KEY=VALUE">
          <TextBox value={envText} onChange={setEnvText} rows={4} />
        </Field>
      </Panel>

      <Panel title="配置文件">
        <ResultBox value={output} rows={22} />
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

      <Panel title="部署命令">
        <ResultBox value={commands} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>改完配置必须 `reread` + `update`，只 `restart` 不会加载新配置。</li>
          <li>Laravel 队列用 `stopwaitsecs` 大于单个任务最长耗时，否则重启会硬杀任务导致重复执行。</li>
          <li>`stopasgroup` / `killasgroup` 保证子进程一起退出，避免留下孤儿进程。</li>
          <li>`supervisorctl status` 显示 FATAL 时先看日志首行，多半是路径错或权限不足。</li>
          <li>多进程队列要关心并发写库冲突，必要时给任务加唯一锁。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
