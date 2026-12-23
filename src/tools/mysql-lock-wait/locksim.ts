/**
 * 简化版 InnoDB 锁推演：
 * - 只区分记录锁（按主键点）、区间锁（范围/间隙）、表级（全表扫描）
 * - SELECT ... FOR UPDATE / UPDATE / DELETE 取 X，FOR SHARE 取 S，普通 SELECT 不加锁
 * - 事务按语句序号轮转执行，遇到冲突进入等待，等待链成环即判死锁
 * 真实 InnoDB 还涉及插入意向锁、唯一索引冲突、意向锁、MDL 等，这里不做完整复刻。
 */

export type LockMode = 'X' | 'S'
export type LockTarget =
  | { kind: 'point'; value: number }
  | { kind: 'range'; from: number; to: number }
  | { kind: 'table' }

export interface Statement {
  tx: string
  raw: string
  action: 'select' | 'update' | 'delete' | 'insert' | 'commit' | 'rollback' | 'unknown'
  table: string
  lockMode: LockMode | null
  target: LockTarget | null
}

export interface Lock {
  table: string
  mode: LockMode
  target: LockTarget
  by: string
}

export interface TimelineRow {
  step: number
  tx: string
  sql: string
  lockText: string
  status: '执行' | '等待' | '阻塞中' | '死锁回滚' | '提交' | '回滚' | '无锁' | '未识别'
  blockedBy: string[]
}

export interface LockResult {
  statements: Statement[]
  timeline: TimelineRow[]
  deadlocks: { victim: string; holdBy: string; waitingFor: string[] }[]
  lockWaits: number
  advice: string[]
  warnings: string[]
}

const PK = (pkColumn: string): string => pkColumn.trim() || 'id'

export function parseStatements(source: string, pkColumn: string): Statement[] {
  const pk = PK(pkColumn)
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--') && !line.startsWith('#'))

  const statements: Statement[] = []
  for (const line of lines) {
    const match = line.match(/^(\w+)\s*:\s*(.+)$/)
    if (!match) {
      statements.push({ tx: '?', raw: line, action: 'unknown', table: '', lockMode: null, target: null })
      continue
    }
    const tx = match[1] as string
    const sql = (match[2] as string).trim()
    const upper = sql.toUpperCase()

    if (/^(COMMIT|END)\b/.test(upper)) {
      statements.push({ tx, raw: sql, action: 'commit', table: '', lockMode: null, target: null })
      continue
    }
    if (/^ROLLBACK\b/.test(upper)) {
      statements.push({ tx, raw: sql, action: 'rollback', table: '', lockMode: null, target: null })
      continue
    }

    let action: Statement['action'] = 'unknown'
    let table = ''
    if (/^SELECT\b/.test(upper)) {
      action = 'select'
      table = sql.match(/\bFROM\s+([`\w.]+)/i)?.[1] ?? ''
    } else if (/^UPDATE\b/.test(upper)) {
      action = 'update'
      table = sql.match(/^UPDATE\s+([`\w.]+)/i)?.[1] ?? ''
    } else if (/^DELETE\b/.test(upper)) {
      action = 'delete'
      table = sql.match(/FROM\s+([`\w.]+)/i)?.[1] ?? ''
    } else if (/^INSERT\b/.test(upper)) {
      action = 'insert'
      table = sql.match(/INTO\s+([`\w.]+)/i)?.[1] ?? ''
    }

    let lockMode: LockMode | null = null
    if (action === 'update' || action === 'delete' || action === 'insert') lockMode = 'X'
    if (action === 'select') {
      if (/FOR\s+UPDATE\s*$/i.test(sql)) lockMode = 'X'
      else if (/FOR\s+SHARE|LOCK\s+IN\s+SHARE\s+MODE/i.test(sql)) lockMode = 'S'
    }

    const target = lockMode ? parseTarget(sql, pk) : null
    statements.push({ tx, raw: sql, action, table: table.replace(/`/g, ''), lockMode, target })
  }
  return statements
}

function parseTarget(sql: string, pk: string): LockTarget {
  const whereMatch = sql.match(/\bWHERE\b([\s\S]*?)(?:\bORDER\s+BY\b|\bLIMIT\b|\bFOR\s+UPDATE\b|\bLOCK\s+IN\b|$)/i)
  if (!whereMatch) return { kind: 'table' }
  const where = (whereMatch[1] as string).trim()
  if (!where) return { kind: 'table' }

  const eq = where.match(/^`?(\w+)`?\s*=\s*(-?\d+)$/)
  if (eq && (eq[1] as string).toLowerCase() === pk.toLowerCase()) return { kind: 'point', value: Number(eq[2]) }

  const between = where.match(/^`?(\w+)`?\s+BETWEEN\s+(-?\d+)\s+AND\s+(-?\d+)$/i)
  if (between && (between[1] as string).toLowerCase() === pk.toLowerCase()) {
    const a = Number(between[2])
    const b = Number(between[3])
    return { kind: 'range', from: Math.min(a, b), to: Math.max(a, b) }
  }

  const cmp = where.match(/^`?(\w+)`?\s*(>=|<=|>|<)\s*(-?\d+)$/)
  if (cmp && (cmp[1] as string).toLowerCase() === pk.toLowerCase()) {
    const value = Number(cmp[3])
    if (cmp[2] === '>') return { kind: 'range', from: value + 1, to: Number.POSITIVE_INFINITY }
    if (cmp[2] === '>=') return { kind: 'range', from: value, to: Number.POSITIVE_INFINITY }
    if (cmp[2] === '<') return { kind: 'range', from: Number.NEGATIVE_INFINITY, to: value - 1 }
    return { kind: 'range', from: Number.NEGATIVE_INFINITY, to: value }
  }

  const inList = where.match(/^`?(\w+)`?\s+IN\s*\(([^)]+)\)$/i)
  if (inList && (inList[1] as string).toLowerCase() === pk.toLowerCase()) {
    const values = (inList[2] as string).split(',').map((item) => Number(item.trim())).filter((item) => Number.isFinite(item))
    if (values.length === 1) return { kind: 'point', value: values[0] as number }
    if (values.length > 1) return { kind: 'range', from: Math.min(...values), to: Math.max(...values) }
  }

  // 非主键条件 / 复杂条件：InnoDB 会锁住扫描过的行，这里近似成表级
  return { kind: 'table' }
}

const overlap = (a: LockTarget, b: LockTarget): boolean => {
  if (a.kind === 'table' || b.kind === 'table') return true
  if (a.kind === 'point' && b.kind === 'point') return a.value === b.value
  if (a.kind === 'point' && b.kind === 'range') return a.value >= b.from && a.value <= b.to
  if (a.kind === 'range' && b.kind === 'point') return b.value >= a.from && b.value <= a.to
  if (a.kind === 'range' && b.kind === 'range') return a.from <= b.to && b.from <= a.to
  return false
}

const conflicts = (a: Lock, b: Lock): boolean =>
  a.table === b.table && overlap(a.target, b.target) && (a.mode === 'X' || b.mode === 'X')

const describeLock = (statement: Statement): string => {
  if (!statement.lockMode || !statement.target) return '不加锁'
  const { target, lockMode } = statement
  const mode = lockMode

  if (target.kind === 'point') return mode + ' 记录锁 ' + statement.table + ' pk=' + target.value
  if (target.kind === 'range') {
    const from = target.from === Number.NEGATIVE_INFINITY ? '-∞' : String(target.from)
    const to = target.to === Number.POSITIVE_INFINITY ? '+∞' : String(target.to)
    return mode + ' 区间锁 ' + statement.table + ' pk∈[' + from + ',' + to + ']'
  }
  return mode + ' 表级锁（全表扫描）' + statement.table
}

/** 等待图找环，返回环上的事务序列 */
const findCycle = (edges: Map<string, Set<string>>): string[] | null => {
  const visiting = new Set<string>()
  const done = new Set<string>()
  const stack: string[] = []

  const walk = (node: string): string[] | null => {
    if (visiting.has(node)) {
      const index = stack.indexOf(node)
      return stack.slice(index >= 0 ? index : 0)
    }
    if (done.has(node)) return null
    visiting.add(node)
    stack.push(node)
    for (const next of edges.get(node) ?? []) {
      const cycle = walk(next)
      if (cycle) return cycle
    }
    stack.pop()
    visiting.delete(node)
    done.add(node)
    return null
  }

  for (const node of edges.keys()) {
    const cycle = walk(node)
    if (cycle) return cycle
  }
  return null
}

export function simulateLocks(source: string, pkColumn: string): LockResult {
  if (!source.trim()) throw new Error('请粘贴事务语句')

  const statements = parseStatements(source, pkColumn)
  if (!statements.some((item) => item.action !== 'unknown')) throw new Error('没有识别出任何 SQL，语句格式应为「T1: UPDATE ...」')

  const byTx = new Map<string, Statement[]>()
  for (const statement of statements) {
    if (statement.tx === '?') continue
    const list = byTx.get(statement.tx) ?? []
    list.push(statement)
    byTx.set(statement.tx, list)
  }
  const txOrder = [...byTx.keys()]
  const maxLen = Math.max(...[...byTx.values()].map((list) => list.length))

  const held = new Map<string, Lock[]>()
  interface WaitInfo {
    blockers: Set<string>
    statement: Statement
    lock: Lock
  }
  const waiting = new Map<string, WaitInfo>()
  const rolledBack = new Set<string>()
  const timeline: TimelineRow[] = []
  const deadlocks: LockResult['deadlocks'] = []
  let lockWaits = 0
  let step = 0

  const releaseTx = (tx: string) => {
    held.delete(tx)
    for (const info of waiting.values()) info.blockers.delete(tx)
    // 阻塞源释放后，等待中的语句可以拿到锁继续执行
    for (const [waiter, info] of [...waiting]) {
      if (rolledBack.has(waiter)) {
        waiting.delete(waiter)
        continue
      }
      if (info.blockers.size > 0) continue
      const list = held.get(waiter) ?? []
      list.push(info.lock)
      held.set(waiter, list)
      waiting.delete(waiter)
      timeline.push({
        step,
        tx: waiter,
        sql: info.statement.raw,
        lockText: describeLock(info.statement) + '（阻塞源已释放，放行）',
        status: '执行',
        blockedBy: [],
      })
    }
  }

  for (let index = 0; index < maxLen; index += 1) {
    for (const tx of txOrder) {
      if (rolledBack.has(tx)) continue
      const statement = byTx.get(tx)?.[index]
      if (!statement) continue
      step += 1

      if (statement.action === 'unknown') {
        timeline.push({ step, tx, sql: statement.raw, lockText: '-', status: '未识别', blockedBy: [] })
        continue
      }
      if (statement.action === 'commit' || statement.action === 'rollback') {
        waiting.delete(tx)
        releaseTx(tx)
        timeline.push({ step, tx, sql: statement.raw, lockText: '释放本事务全部锁', status: statement.action === 'commit' ? '提交' : '回滚', blockedBy: [] })
        continue
      }
      if (waiting.has(tx)) {
        const info = waiting.get(tx) as WaitInfo
        timeline.push({ step, tx, sql: statement.raw, lockText: '-', status: '阻塞中', blockedBy: [...info.blockers] })
        continue
      }
      if (!statement.lockMode || !statement.target) {
        timeline.push({ step, tx, sql: statement.raw, lockText: '不加锁', status: '无锁', blockedBy: [] })
        continue
      }

      const myLock: Lock = { table: statement.table, mode: statement.lockMode, target: statement.target, by: tx }
      const blockers: string[] = []
      for (const [owner, locks] of held) {
        if (owner === tx) continue
        if (locks.some((lock) => conflicts(lock, myLock))) blockers.push(owner)
      }

      if (blockers.length === 0) {
        const list = held.get(tx) ?? []
        list.push(myLock)
        held.set(tx, list)
        timeline.push({ step, tx, sql: statement.raw, lockText: describeLock(statement), status: '执行', blockedBy: [] })
        continue
      }

      lockWaits += 1
      waiting.set(tx, { blockers: new Set(blockers), statement, lock: myLock })
      timeline.push({ step, tx, sql: statement.raw, lockText: describeLock(statement), status: '等待', blockedBy: blockers })

      // 等待图：tx → 阻塞它的持有者；成环即死锁
      const edges = new Map<string, Set<string>>()
      for (const [waiter, info] of waiting) edges.set(waiter, new Set(info.blockers))
      const cycle = findCycle(edges)
      if (cycle) {
        // InnoDB 通常回滚「修改行更少」的事务，这里取后进入等待的那个
        const victim = [...cycle].reverse().find((item) => waiting.has(item)) ?? tx
        rolledBack.add(victim)
        waiting.delete(victim)
        deadlocks.push({ victim, holdBy: cycle.join(' → '), waitingFor: cycle })
        timeline.push({ step, tx: victim, sql: '(InnoDB 检测到死锁，回滚该事务)', lockText: '释放本事务全部锁', status: '死锁回滚', blockedBy: [] })
        releaseTx(victim)
      }
    }
  }

  const advice: string[] = []
  if (deadlocks.length > 0) {
    advice.push('死锁根因：两个事务以不同顺序锁同一批行。统一加锁顺序（例如都按主键升序、都用 SELECT ... ORDER BY id FOR UPDATE 预锁）即可消除大部分死锁')
    advice.push('把大事务拆小：先查后写、先锁主表再锁明细，避免一个事务里横跨多张表乱序加锁')
    advice.push('业务层要能重试：捕获 MySQL 1213（Deadlock）后随机退避 10–50ms 重试，不要直接抛 500')
  } else if (lockWaits > 0) {
    advice.push('存在锁等待但没有成环：缩短持锁时间（把 RPC/文件写入移出事务）、给 WHERE 条件补索引，能让等待消失')
    advice.push('读写分离场景下，读请求用普通 SELECT（快照读）不会加锁；只有 FOR UPDATE 才进锁队列')
  } else {
    advice.push('当前顺序没有冲突：注意这只是本推演的执行序，真实并发下语句可能交错，仍建议保持短事务')
  }
  if (statements.some((item) => item.target?.kind === 'table' && item.lockMode)) {
    advice.push('出现了表级（全表扫描）锁：WHERE 条件没走索引，InnoDB 会把扫过的行全锁上，务必给条件列建索引')
  }
  advice.push('排查线上实际等待：SELECT * FROM performance_schema.data_lock_waits; 配合 INNODB_TRX 看阻塞源头')

  const warnings: string[] = []
  if (statements.some((item) => item.action === 'unknown')) warnings.push('有语句没识别出来，只支持 SELECT / UPDATE / DELETE / INSERT / COMMIT / ROLLBACK 开头')
  if (txOrder.length > 4) warnings.push('事务数 ' + txOrder.length + ' 个，推演仍按语句轮转顺序执行，真实并发交错更复杂')
  warnings.push('本推演把非主键条件一律近似为表级锁，也不区分 RR / RC 隔离级别对间隙锁的影响（RC 下基本没有间隙锁）')

  return { statements, timeline, deadlocks, lockWaits, advice, warnings }
}
