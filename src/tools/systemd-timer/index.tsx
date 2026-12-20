import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const parseField = (value: string, min: number, max: number, name: string): { set: Set<number> | null; error: string } => {
  const result = new Set<number>()
  for (const part of value.split(',')) {
    const piece = part.trim()
    if (!piece) continue
    if (piece === '*') {
      for (let i = min; i <= max; i += 1) result.add(i)
      continue
    }
    const stepMatch = piece.match(/^(\*|\d+(?:-\d+)?)\/(\d+)$/)
    if (stepMatch) {
      const step = Number(stepMatch[2])
      if (!step || step <= 0) return { set: null, error: `${name} 的步长不合法` }
      let start = min
      let end = max
      if (stepMatch[1] !== '*') {
        const range = stepMatch[1].split('-').map(Number)
        start = range[0]
        end = range[1] ?? max
      }
      for (let i = start; i <= end; i += step) result.add(i)
      continue
    }
    const rangeMatch = piece.match(/^(\d+)-(\d+)$/)
    if (rangeMatch) {
      const a = Number(rangeMatch[1])
      const b = Number(rangeMatch[2])
      if (a < min || b > max || a > b) return { set: null, error: `${name} 范围越界` }
      for (let i = a; i <= b; i += 1) result.add(i)
      continue
    }
    if (/^\d+$/.test(piece)) {
      const value2 = Number(piece)
      if (value2 < min || value2 > max) return { set: null, error: `${name} 超出 ${min}–${max}` }
      result.add(value2)
      continue
    }
    return { set: null, error: `${name} 含无法识别的片段「${piece}」` }
  }
  return { set: result, error: '' }
}

const pad = (value: number) => String(value).padStart(2, '0')

export default function SystemdTimerTool() {
  const [cron, setCron] = useState('30 3 * * 1-5')
  const [name, setName] = useState('backup')
  const [command, setCommand] = useState('/usr/local/bin/backup.sh')
  const [workdir, setWorkdir] = useState('/var/www')
  const [user, setUser] = useState('www-data')
  const toast = useToast()

  const parsed = useMemo(() => {
    const parts = cron.trim().split(/\s+/)
    if (parts.length !== 5) return { error: '需要 5 个字段：分 时 日 月 周', calendar: '', human: '', next: '' as string }
    const [m, h, dom, mon, dow] = parts
    const minute = parseField(m, 0, 59, '分钟')
    const hour = parseField(h, 0, 23, '小时')
    const day = parseField(dom, 1, 31, '日')
    const month = parseField(mon, 1, 12, '月')
    const weekday = parseField(dow.replace(/7/g, '0'), 0, 6, '星期')
    const error = minute.error || hour.error || day.error || month.error || weekday.error
    if (error) return { error, calendar: '', human: '', next: '' }

    const mSet = [...(minute.set ?? [])].sort((a, b) => a - b)
    const hSet = [...(hour.set ?? [])].sort((a, b) => a - b)
    const domAll = (day.set?.size ?? 0) === 31
    const monAll = (month.set?.size ?? 0) === 12
    const dowAll = (weekday.set?.size ?? 0) === 7
    const stepEvery = (set: Set<number>, min: number, max: number) => {
      const list = [...set].sort((a, b) => a - b)
      const step = list.length > 1 ? list[1] - list[0] : 0
      if (!step) return 0
      for (let i = 0; i < list.length; i += 1) if (list[i] !== list[0] + i * step) return 0
      return list[0] === min && list[list.length - 1] + step > max ? step / 1 : 0
    }
    const minuteEvery = (minute.set?.size ?? 0) === 60 ? 1 : stepEvery(minute.set ?? new Set(), 0, 59)
    const hourEvery = (hour.set?.size ?? 0) === 24 ? 1 : stepEvery(hour.set ?? new Set(), 0, 23)

    const timePart = (hh: number, mm: number) => `${pad(hh)}:${pad(mm)}`
    const dowNames = [...(weekday.set ?? [])].map((d) => DOW[d])
    // 连续的星期区间写成 Mon..Fri
    const dowSet = [...(weekday.set ?? [])].sort((a, b) => a - b)
    const contiguous = dowSet.length > 2 && dowSet.every((value, index) => value === dowSet[0] + index)
    const dowText = contiguous ? `${DOW[dowSet[0]]}..${DOW[dowSet[dowSet.length - 1]]}` : dowNames.join(',')

    let calendar = ''
    if (!domAll && !dowAll) {
      calendar = '不可直接对应：systemd 不支持「日 或 星期」同时限定的 OR 语义，建议拆成两个 timer，或只保留一个条件'
    } else if (mSet.length === 1 && mSet[0] === 0 && hourEvery > 1 && domAll && monAll && dowAll) {
      calendar = `*-*-* *:0/${hourEvery}:00`
    } else if (minuteEvery > 1 && hSet.length === 24 && domAll && monAll && dowAll) {
      calendar = `*-*-* *:00/${minuteEvery}:00`
    } else if (mSet.length === 1 && hSet.length === 1) {
      const base = `${timePart(hSet[0], mSet[0])}`
      if (domAll && monAll && dowAll) calendar = `*-*-* ${base}:00`
      else if (!dowAll && domAll) calendar = `${dowText} ${base}:00`
      else if (dowAll && !domAll) calendar = `*-*-${[...(day.set ?? [])].map(pad).join(',')} ${base}:00`
      else calendar = `${dowText} *-*-${[...(day.set ?? [])].map(pad).join(',')} ${base}:00`
    } else if (mSet.length === 1 && hSet.length > 1 && domAll && monAll) {
      const times = hSet.map((hh) => timePart(hh, mSet[0]))
      const suffix = times.length === 1 ? ':00' : ''
      calendar = dowAll ? `*-*-* ${times.join(',')}${suffix}` : `${dowText} ${times.join(',')}${suffix}`
    } else {
      calendar = '表达式较复杂（多项分钟 × 多项小时），建议改成「每小时/每 N 分钟」的粗粒度，或在脚本里自己判断'
    }

    const perDay = mSet.length * hSet.length
    const human =
      dowAll && domAll
        ? `每天 ${hSet.map((hh) => pad(hh)).join('/')} 点 ${mSet.map(pad).join('/')} 分，共 ${perDay} 次`
        : `${dowNames.join('、')} ${hSet.map(pad).join('/')}:${mSet.map(pad).join('/')}，每周 ${perDay} 次`
    return { error: '', calendar, human, next: `${mSet.length}×${hSet.length}` }
  }, [cron])

  const timerUnit = `[Unit]
Description=定时任务 ${name}

[Timer]
OnCalendar=${parsed.calendar || '*-*-* 03:30:00'}
Persistent=true

[Install]
WantedBy=timers.target`

  const serviceUnit = `[Unit]
Description=${name} 执行脚本

[Service]
Type=oneshot
User=${user}
WorkingDirectory=${workdir}
ExecStart=${command}`

  const cmds = `# 1. 写入单元文件
sudo tee /etc/systemd/system/${name}.timer > /dev/null <<'EOF'
${timerUnit}
EOF

sudo tee /etc/systemd/system/${name}.service > /dev/null <<'EOF'
${serviceUnit}
EOF

# 2. 重新加载并启用
sudo systemctl daemon-reload
sudo systemctl enable --now ${name}.timer

# 3. 查看下次触发时间与日志
systemctl list-timers ${name}.timer
journalctl -u ${name}.service -n 50 --no-pager`

  return (
    <ToolLayout title="Cron 转 systemd Timer" description="Linux 上 cron 精度只到分钟、失败无日志，换成 timer 能 Persistent 补跑、能查 journal">
      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="crontab 表达式" inline hint="分 时 日 月 周">
            <Input value={cron} onChange={setCron} ariaLabel="cron" style={{ minWidth: 220 }} />
          </Field>
          <Field label="单元名" inline>
            <Input value={name} onChange={setName} ariaLabel="单元名" />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="命令" inline>
            <Input value={command} onChange={setCommand} ariaLabel="命令" style={{ minWidth: 260 }} />
          </Field>
          <Field label="工作目录" inline>
            <Input value={workdir} onChange={setWorkdir} ariaLabel="工作目录" />
          </Field>
          <Field label="运行用户" inline>
            <Input value={user} onChange={setUser} ariaLabel="运行用户" />
          </Field>
        </div>
      </Panel>

      <Panel title="解析">
        {parsed.error ? (
          <p style={{ margin: 0, color: 'var(--danger)', fontSize: 13.5 }}>{parsed.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 150 }}>OnCalendar</td>
                <td className="mono">{parsed.calendar}</td>
              </tr>
              <tr>
                <td>含义</td>
                <td>{parsed.human}</td>
              </tr>
              <tr>
                <td>时间点数量</td>
                <td className="mono">{parsed.next}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Panel
        title={`${name}.timer`}
        action={<Button variant="ghost" onClick={() => copyText(timerUnit).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={timerUnit} rows={10} />
      </Panel>

      <Panel
        title={`${name}.service`}
        action={<Button variant="ghost" onClick={() => copyText(serviceUnit).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={serviceUnit} rows={8} />
      </Panel>

      <Panel
        title="部署命令"
        action={<Button variant="ghost" onClick={() => copyText(cmds).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={cmds} rows={14} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          <code className="mono">Persistent=true</code> 让机器关机错过的任务在开机后补跑一次；
          <code className="mono">OnCalendar</code> 的星期用 <code className="mono">Mon..Fri</code> 或 <code className="mono">Mon,Wed</code> 表示，
          用 <code className="mono">systemd-analyze calendar "*-*-* 03:30:00"</code> 可以先验证再启用。
        </p>
      </Panel>
    </ToolLayout>
  )
}
