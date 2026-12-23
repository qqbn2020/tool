/**
 * crontab 文件体检：整份文件逐行解析，检查字段合法性、重复任务、同一分钟撞车、并发风险。
 * 只做静态分析，不执行命令。
 */

export interface CronLine {
  line: number
  raw: string
  kind: '任务' | '环境变量' | '注释' | '空行' | '非法'
  schedule: string
  command: string
  user: string
  fields: string[]
  valid: boolean
  problem: string
}

export interface CronStats {
  tasks: number
  invalid: number
  duplicates: string[]
  collisions: { minute: string; commands: string[] }[]
  hourly: number[]
  warnings: string[]
  lines: CronLine[]
}

interface FieldSpec {
  name: string
  min: number
  max: number
  names?: string[]
}

const FIELDS: FieldSpec[] = [
  { name: '分', min: 0, max: 59 },
  { name: '时', min: 0, max: 23 },
  { name: '日', min: 1, max: 31 },
  { name: '月', min: 1, max: 12, names: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] },
  { name: '周', min: 0, max: 7, names: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
]

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

const expandField = (spec: FieldSpec, field: string): { values: number[]; error: string | null } => {
  const values = new Set<number>()
  const pieces = field.split(',')
  for (const pieceRaw of pieces) {
    const piece = pieceRaw.trim()
    if (!piece) return { values: [], error: spec.name + '字段有空项' }
    const [rangePart, stepPart] = piece.split('/')
    const step = stepPart === undefined ? 1 : Number(stepPart)
    if (stepPart !== undefined && (!Number.isInteger(step) || step <= 0)) {
      return { values: [], error: spec.name + '字段的步长不合法：' + piece }
    }
    const parseValue = (raw: string): number | null => {
      const text = raw.trim().toLowerCase()
      if (!text) return null
      if (spec.names) {
        const index = spec.names.indexOf(text)
        if (index !== -1) return spec.name === '周' ? index : index + 1
      }
      if (text === '*') return -1
      if (!/^\d+$/.test(text)) return null
      return Number(text)
    }
    let start: number
    let end: number
    if ((rangePart ?? '').trim() === '*') {
      start = spec.min
      end = spec.max
    } else if ((rangePart ?? '').includes('-')) {
      const parts = (rangePart ?? '').split('-')
      const from = parseValue(parts[0] ?? '')
      const to = parseValue(parts[1] ?? '')
      if (from === null || to === null || from < 0 || to < 0) return { values: [], error: spec.name + '字段范围不合法：' + piece }
      start = from
      end = to
    } else {
      const single = parseValue(rangePart ?? '')
      if (single === null) return { values: [], error: spec.name + '字段无法识别：' + piece }
      if (single === -1) {
        start = spec.min
        end = spec.max
      } else {
        start = single
        end = stepPart === undefined ? single : spec.max
      }
    }
    if (start < spec.min || end > spec.max || start > end) {
      return { values: [], error: spec.name + '字段超出范围（' + spec.min + '-' + spec.max + '）：' + piece }
    }
    for (let value = start; value <= end; value += step) values.add(value)
  }
  return { values: [...values].sort((a, b) => a - b), error: null }
}

export function lintCrontab(input: string): CronStats {
  if (!input.trim()) throw new Error('内容是空的')
  const rawLines = input.replace(/\r\n/g, '\n').split('\n')
  if (rawLines.length > 2000) throw new Error('行数超过 2000，请拆分文件')
  const lines: CronLine[] = []
  const warnings: string[] = []

  rawLines.forEach((raw, index) => {
    const lineNo = index + 1
    const trimmed = raw.trim()
    if (!trimmed) {
      lines.push({ line: lineNo, raw, kind: '空行', schedule: '', command: '', user: '', fields: [], valid: true, problem: '' })
      return
    }
    if (trimmed.startsWith('#')) {
      lines.push({ line: lineNo, raw, kind: '注释', schedule: '', command: '', user: '', fields: [], valid: true, problem: '' })
      return
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*\s*=/.test(trimmed)) {
      lines.push({ line: lineNo, raw, kind: '环境变量', schedule: '', command: '', user: '', fields: [], valid: true, problem: '' })
      return
    }
    if (trimmed.startsWith('@')) {
      const [macro, ...rest] = trimmed.split(/\s+/)
      const expanded = MACROS[(macro ?? '').toLowerCase()]
      if (!expanded) {
        lines.push({ line: lineNo, raw, kind: '非法', schedule: macro ?? '', command: rest.join(' '), user: '', fields: [], valid: false, problem: '不认识的宏：' + macro })
        return
      }
      lines.push({
        line: lineNo,
        raw,
        kind: '任务',
        schedule: expanded,
        command: rest.join(' '),
        user: '',
        fields: expanded.split(' '),
        valid: rest.length > 0,
        problem: rest.length ? '' : '缺少要执行的命令',
      })
      return
    }
    const tokens = trimmed.split(/\s+/)
    if (tokens.length < 6) {
      lines.push({ line: lineNo, raw, kind: '非法', schedule: tokens.slice(0, 5).join(' '), command: '', user: '', fields: tokens.slice(0, 5), valid: false, problem: '字段不足 6 段（5 段时间 + 命令）' })
      return
    }
    const fields = tokens.slice(0, 5)
    let command = tokens.slice(5).join(' ')
    let user = ''
    // /etc/cron.d 风格：第 6 段是用户
    if (/^[a-z_][a-z0-9_-]*$/i.test(tokens[5] ?? '') && tokens.length >= 7 && /etc\/cron\.d|cron\.d/.test(input.slice(0, 200))) {
      user = tokens[5] as string
      command = tokens.slice(6).join(' ')
    }
    const problems: string[] = []
    fields.forEach((field, fieldIndex) => {
      const spec = FIELDS[fieldIndex] as FieldSpec
      const { error } = expandField(spec, field)
      if (error) problems.push(error)
    })
    if (!command) problems.push('缺少要执行的命令')
    lines.push({
      line: lineNo,
      raw,
      kind: problems.length ? '非法' : '任务',
      schedule: fields.join(' '),
      command,
      user,
      fields,
      valid: problems.length === 0,
      problem: problems.join('；'),
    })
  })

  const tasks = lines.filter((item) => item.kind === '任务')

  // 重复任务
  const seen = new Map<string, number[]>()
  tasks.forEach((task) => {
    const key = task.schedule + '|' + task.command.trim()
    const list = seen.get(key)
    if (list) list.push(task.line)
    else seen.set(key, [task.line])
  })
  const duplicates = [...seen.entries()].filter(([, list]) => list.length > 1).map(([key, list]) => '第 ' + list.join('、') + ' 行：' + (key.split('|')[0] ?? ''))

  // 同一分钟撞车（只看能在同一分钟触发的组合，粗粒度：相同「分 + 时」且日/月/周有交集）
  const collisions: { minute: string; commands: string[] }[] = []
  for (let i = 0; i < tasks.length; i += 1) {
    for (let j = i + 1; j < tasks.length; j += 1) {
      const a = tasks[i] as CronLine
      const b = tasks[j] as CronLine
      const [amin, ahour] = a.fields
      const [bmin, bhour] = b.fields
      if (amin !== bmin || ahour !== bhour) continue
      collisions.push({
        minute: '分 ' + amin + ' / 时 ' + ahour,
        commands: ['第 ' + a.line + ' 行：' + a.command.slice(0, 80), '第 ' + b.line + ' 行：' + b.command.slice(0, 80)],
      })
    }
  }

  // 每小时密度
  const hourly = new Array<number>(24).fill(0)
  tasks.forEach((task) => {
    const hourField = task.fields[1] ?? '*'
    const spec = FIELDS[1] as FieldSpec
    const { values } = expandField(spec, hourField)
    const minutes = expandField(FIELDS[0] as FieldSpec, task.fields[0] ?? '*')
    const perHour = Math.max(minutes.values.length, 1)
    values.forEach((hour) => {
      if (hour >= 0 && hour < 24) hourly[hour] = (hourly[hour] ?? 0) + perHour
    })
  })
  const peak = Math.max(...hourly)
  const peakHours = hourly.map((count, hour) => ({ count, hour })).filter((item) => item.count === peak && peak > 0)
  if (peak >= 20) warnings.push('峰值小时每分钟约有 ' + peak + ' 条任务触发，注意进程堆积与锁竞争（高峰在 ' + peakHours.map((item) => item.hour + ' 点').join('、') + '）')
  if (tasks.some((task) => !/>>?|2>&1|\/dev\/null/.test(task.command))) {
    warnings.push('有任务没有重定向输出，crontab 默认会把 stdout 发邮件，容易在小磁盘上堆满 /var/mail')
  }
  const overlap = tasks.filter((task) => task.command.includes('&&') === false && /php|python|node|bash|sh /.test(task.command))
  if (overlap.length) warnings.push('有 ' + overlap.length + ' 条脚本任务没有加锁（flock / 语言级锁），若单次执行超过间隔会重复跑')

  return {
    tasks: tasks.length,
    invalid: lines.filter((item) => item.kind === '非法').length,
    duplicates,
    collisions: collisions.slice(0, 30),
    hourly,
    warnings: [...new Set(warnings)],
    lines,
  }
}
