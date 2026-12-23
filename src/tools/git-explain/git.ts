/**
 * Git 命令解释：拆 token、解释子命令与参数、给出危险等级与撤销办法。
 * 纯查表 + 规则匹配，不执行任何命令。
 */

export type RiskLevel = '安全' | '注意' | '危险' | '毁灭性'

export interface ExplainPart {
  token: string
  kind: '命令' | '子命令' | '参数' | '对象'
  explain: string
}

export interface GitExplainResult {
  parts: ExplainPart[]
  summary: string
  risk: { level: RiskLevel; reasons: string[]; recovery: string[] }
  warnings: string[]
}

const RISK_ORDER: Record<RiskLevel, number> = { 安全: 0, 注意: 1, 危险: 2, 毁灭性: 3 }

const SUBCOMMANDS: Record<string, string> = {
  add: '把工作区的改动加入暂存区（下一次 commit 的内容范围）',
  am: '把邮箱里的 patch 应用成提交',
  apply: '把 diff / patch 打到工作区（不产生提交）',
  archive: '把某个提交打包成 tar / zip',
  bisect: '二分查找引入 bug 的提交',
  blame: '逐行显示最后一次改动它的提交',
  branch: '列出、创建或删除本地分支',
  checkout: '切换分支或恢复文件（老命令，switch / restore 是它的拆分版）',
  'cherry-pick': '把指定提交的改动复制到当前分支（生成新提交）',
  clean: '删除工作区里未被 Git 跟踪的文件',
  clone: '把远程仓库完整复制到本地',
  commit: '把暂存区内容记录成一次提交',
  config: '读写 Git 配置（可分全局 / 仓库级）',
  describe: '用最近的 tag 描述当前提交',
  diff: '比较工作区、暂存区、提交之间的差异',
  fetch: '从远程下载对象和引用，但不改动本地分支',
  'filter-branch': '批量改写历史提交（官方已不推荐，建议 git filter-repo）',
  'format-patch': '把提交导出成 .patch 邮件格式文件',
  fsck: '检查仓库对象完整性',
  gc: '清理无用对象、压缩仓库',
  init: '在当前目录初始化一个新仓库',
  log: '查看提交历史',
  merge: '把另一个分支的历史合并进当前分支',
  mv: '移动或重命名被跟踪的文件',
  notes: '给提交附加备注',
  prune: '删除远程已不存在的跟踪引用',
  pull: '等价于 fetch + merge（或 rebase）',
  push: '把本地提交上传到远程仓库',
  reflog: '查看 HEAD 与分支的移动记录（误操作的救命工具）',
  rebase: '把当前分支的提交在另一个基点上重新播放（会改写提交哈希）',
  remote: '管理远程仓库地址',
  reset: '把分支指针移到某个提交，可选同时重置暂存区和工作区',
  restore: '恢复工作区或暂存区的文件内容',
  revert: '生成一个反向提交来抵消指定提交（不改写历史）',
  rm: '从工作区和索引里删除文件',
  shortlog: '按作者汇总提交',
  show: '显示某个对象（提交、tag、文件）的详情',
  stash: '把未提交的改动暂存起来，工作区回到干净状态',
  status: '查看当前分支、暂存区和工作区状态',
  submodule: '管理子模块',
  switch: '切换分支（比 checkout 更专注）',
  tag: '创建、列出、删除标签',
  worktree: '在同一仓库上挂多个工作目录',
}

const FLAGS: Record<string, string> = {
  '-a': '包含所有已跟踪文件的改动',
  '-am': '等于 -a + -m：把所有已跟踪改动提交并直接给消息',
  '-A': '包含新增、修改、删除全部改动',
  '--all': '作用于全部分支 / 全部改动',
  '--amend': '修改最近一次提交（会换掉提交哈希）',
  '-b': '创建并切换到新分支',
  '-B': '创建分支，已存在则强制重置到当前提交',
  '-c': '创建分支但不切换 / 或临时覆盖某项配置',
  '--cached': '只作用于暂存区（索引）',
  '-d': '删除已合并的分支 / 分离模式',
  '-D': '强制删除分支，不管是否已合并',
  '--delete': '删除远程分支或标签',
  '--depth': '浅克隆，只取最近 N 个提交',
  '--dry-run': '只演练不真正执行',
  '-f': '强制：覆盖已有内容，可能丢数据',
  '--force': '强制：覆盖远端历史或本地改动',
  '--force-with-lease': '强制推送，但如果远端已被别人更新则拒绝（比 --force 安全）',
  '--hard': '同时重置暂存区和工作区，未提交改动直接消失',
  '-i': '交互模式，逐条挑选 / 编辑',
  '--interactive': '交互模式，逐条挑选 / 编辑',
  '-m': '提交消息',
  '-n': '只显示条数 / 不真正执行',
  '--no-ff': '即使能快进也生成一个合并提交',
  '--no-verify': '跳过 pre-commit / pre-push 钩子检查',
  '-p': '逐块选择（patch 模式） / 分页输出',
  '--patch': '逐块选择要暂存的改动',
  '--prune': '同时清掉远程已删除的引用',
  '-q': '安静模式，少打印',
  '-r': '递归',
  '--rebase': '拉取后用 rebase 而不是 merge',
  '--set-upstream': '把本地分支和远程分支建立跟踪关系',
  '-u': '建立上游跟踪 / 包含未跟踪文件',
  '--soft': '只移动分支指针，暂存区和工作区保持不动',
  '--mixed': '默认行为：移动指针并重置暂存区，工作区不动',
  '--squash': '把对方所有提交压成一个待提交的改动',
  '-t': '指定 tag / 模板',
  '-v': '输出更详细 / 显示 diff',
  '--orphan': '创建一个没有历史的新分支',
  '--allow-empty': '允许创建空提交',
  '--bare': '创建裸仓库（没有工作区）',
  '--single-branch': '只克隆一个分支',
  '--recurse-submodules': '连同子模块一起处理',
  '--stat': '显示改动统计而不是完整 diff',
  '--oneline': '每个提交压成一行',
  '--graph': '用字符画显示分支图',
  '--name-only': '只列改动的文件名',
  '--staged': '针对暂存区',
  '--keep-index': '保留暂存区内容不动',
  '--include-untracked': '连未跟踪文件一起暂存',
  '-x': '连被 .gitignore 忽略的文件一起清掉',
  '-fd': '强制删除未跟踪的文件和目录',
  '-fdx': '强制删除未跟踪文件、目录和被忽略的文件',
  '--filter': '按条件筛选（如 blob:none 做部分克隆）',
}

const OBJECT_HINTS: { pattern: RegExp; explain: string }[] = [
  { pattern: /^origin$|^upstream$/, explain: '远程仓库名（origin 是 clone 时的默认名字）' },
  { pattern: /^HEAD[~^]\d*$/, explain: '相对引用：HEAD 往前数第几个提交' },
  { pattern: /^HEAD$/, explain: '当前检出的提交' },
  { pattern: /^HEAD~1$|^HEAD\^$/, explain: '当前提交的父提交' },
  { pattern: /^[0-9a-f]{7,40}$/, explain: '提交哈希（前 7 位通常就够）' },
  { pattern: /\.\.\.?/, explain: '提交范围，例如 main..feature 表示「feature 有而 main 没有的提交」' },
  { pattern: /^\.$/, explain: '当前目录（限制作用范围）' },
  { pattern: /^:$/, explain: '暂存区（git show :file 表示看暂存区版本）' },
  { pattern: /^stash@\{\d+\}$/, explain: '某一条 stash 记录' },
  { pattern: /^v?\d+\.\d+/, explain: '标签名' },
  { pattern: /^--\s*$/, explain: '分隔符：后面的都当路径，不再当分支名' },
]

const explainToken = (token: string): { explain: string; kind: '参数' | '对象' } | null => {
  if (FLAGS[token]) return { explain: FLAGS[token] as string, kind: '参数' }
  const eq = token.indexOf('=')
  if (eq > 0 && FLAGS[token.slice(0, eq)]) return { explain: FLAGS[token.slice(0, eq)] + '，值：' + token.slice(eq + 1), kind: '参数' }
  // 组合短参数，如 -am / -fdx
  if (/^-[A-Za-z]{2,}$/.test(token)) {
    const letters = token.slice(1).split('')
    const known = letters.map((letter) => FLAGS['-' + letter]).filter(Boolean)
    if (known.length) return { explain: '组合参数：' + known.join('；'), kind: '参数' }
  }
  if (/^-\d+$/.test(token)) return { explain: '限制输出条数：' + token.slice(1), kind: '参数' }
  for (const hint of OBJECT_HINTS) if (hint.pattern.test(token)) return { explain: hint.explain, kind: '对象' }
  return null
}

export function splitCommand(input: string): string[] {
  const tokens: string[] = []
  let current = ''
  let quote: string | null = null
  let has = false
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i] as string
    if (quote) {
      if (char === quote) quote = null
      else if (char === '\\' && quote === '"' && i + 1 < input.length) {
        current += input[i + 1]
        i += 1
      } else current += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      has = true
      continue
    }
    if (/\s/.test(char)) {
      if (has || current) tokens.push(current)
      current = ''
      has = false
      continue
    }
    current += char
  }
  if (quote) throw new Error('引号没有闭合')
  if (has || current) tokens.push(current)
  return tokens
}

export function explainGitCommand(input: string): GitExplainResult {
  const cleaned = input.replace(/^\s*\$?\s*/, '').trim()
  if (!cleaned) throw new Error('命令是空的')
  if (cleaned.length > 4000) throw new Error('命令过长，请一次只解释一条')
  if (/\n/.test(cleaned)) throw new Error('一次只解释一条命令（检测到换行）')
  if (/(;|&&|\|\||\|)/.test(cleaned)) throw new Error('检测到管道或命令连接符，请拆成单条命令分别解释')

  const tokens = splitCommand(cleaned)
  if (!tokens.length) throw new Error('命令是空的')
  const warnings: string[] = []
  const parts: ExplainPart[] = []
  let offset = 0
  if ((tokens[0] ?? '').toLowerCase() === 'git') {
    parts.push({ token: tokens[0] as string, kind: '命令', explain: 'Git 命令行入口' })
    offset = 1
  } else {
    warnings.push('命令没有以 git 开头，按 git 子命令解析')
  }

  const rest = tokens.slice(offset)
  if (!rest.length) throw new Error('只有 git，没有子命令')
  const sub = (rest[0] as string).toLowerCase()
  const subExplain = SUBCOMMANDS[sub]
  if (!subExplain) {
    warnings.push('内置词典里没有子命令 “' + sub + '”，只按参数做通用解释')
  }
  parts.push({ token: rest[0] as string, kind: '子命令', explain: subExplain ?? '未知子命令' })

  rest.slice(1).forEach((token) => {
    const explained = explainToken(token)
    if (explained) {
      parts.push({ token, kind: explained.kind, explain: explained.explain })
      return
    }
    if (/^-/.test(token)) {
      parts.push({ token, kind: '参数', explain: '未收录的参数，按常见约定可能是开关项，请查 git help ' + sub })
      return
    }
    parts.push({ token, kind: '对象', explain: '对象参数：分支名 / 远程名 / 提交哈希 / 文件路径之一' })
  })

  const flags = rest.filter((token) => token.startsWith('-'))
  const has = (...list: string[]) => list.some((flag) => flags.includes(flag))
  const reasons: string[] = []
  const recovery: string[] = []
  let level: RiskLevel = '安全'

  const raise = (next: RiskLevel) => {
    if (RISK_ORDER[next] > RISK_ORDER[level]) level = next
  }

  if (sub === 'push') {
    if (has('-f', '--force')) {
      raise('危险')
      reasons.push('--force 会用本地历史覆盖远端，别人已推的提交可能被抹掉')
      recovery.push('如果远端被别人更新过，改用 --force-with-lease；已经覆盖的话在远端 reflog 或 CI 记录里找旧 SHA 后 git push --force 回去')
    } else if (has('--force-with-lease')) {
      raise('注意')
      reasons.push('--force-with-lease 仍是强制推送，但远端有新提交时会拒绝')
      recovery.push('推送前先 git fetch 看一眼远端有没有新提交')
    }
    if (has('--delete') || flags.includes('-d')) {
      raise('危险')
      reasons.push('删除远端分支会同时删掉别人看到的分支引用')
      recovery.push('删除前先记下分支顶端 SHA，必要时 git push origin <sha>:refs/heads/<branch> 恢复')
    }
    if (has('--no-verify')) {
      raise('注意')
      reasons.push('--no-verify 跳过钩子检查，可能把不合规代码推上去')
    }
  }

  if (sub === 'reset') {
    if (has('--hard')) {
      raise('危险')
      reasons.push('--hard 会丢弃暂存区和工作区里所有未提交的改动')
      recovery.push('未提交的改动 git 无法恢复；如果只是提交被移走，用 git reset --hard ORIG_HEAD 或 git reflog 找回原 SHA')
    } else {
      raise('注意')
      reasons.push('reset 会移动分支指针，提交从分支上「消失」（git reflog 里还在）')
      recovery.push('误操作后用 git reflog 找到原 SHA，再 git reset --hard <sha> 回去')
    }
  }

  if (sub === 'clean') {
    raise(has('-x', '-fdx', '-fd') ? '危险' : '注意')
    reasons.push('clean 删除的文件没有进过 Git，删掉就无法找回')
    recovery.push('先加 -n 演练一遍看要删哪些；确认无误再去掉 -n')
    if (has('-x', '-fdx')) {
      raise('危险')
      reasons.push('-x 连 .gitignore 忽略的文件（如 .env、构建产物）一起删')
    }
  }

  if (sub === 'branch') {
    if (has('-D')) {
      raise('危险')
      reasons.push('-D 强制删除分支，未合并的提交会脱离引用')
      recovery.push('删除后立刻用 git branch <name> <sha> 重建（SHA 从 git reflog 或输出里找）')
    } else if (has('-d')) {
      raise('注意')
      reasons.push('-d 只允许删除已合并分支，相对安全')
    }
    if (has('-f')) {
      raise('危险')
      reasons.push('-f 会把已有分支强行指到别处，原提交失去引用')
    }
  }

  if (sub === 'rebase') {
    raise('注意')
    reasons.push('rebase 会重写提交哈希，已推送的分支再推需要强制')
    recovery.push('出错时 git rebase --abort；已经推过就避免对共享分支 rebase')
    if (has('-i')) warnings.push('交互式 rebase 会打开编辑器，注意 squash / drop 会改变提交数量')
  }

  if (sub === 'filter-branch') {
    raise('毁灭性')
    reasons.push('filter-branch 全量改写历史，所有提交哈希都会变，协作者需要重新克隆')
    recovery.push('操作前先 git clone --mirror 备份；优先改用 git filter-repo')
  }

  if (sub === 'stash') {
    const action = rest[1] ?? ''
    if (action === 'drop' || action === 'clear') {
      raise('危险')
      reasons.push('drop / clear 会丢弃 stash 记录，且不在普通 reflog 里')
      recovery.push('刚误删可试 git fsck --lost-found 找回悬空提交')
    }
  }

  if (sub === 'reflog' && (rest[1] === 'delete' || rest[1] === 'expire')) {
    raise('危险')
    reasons.push('删除 reflog 会失去误操作的最后一道保险')
  }

  if (sub === 'gc' && has('--prune=now', '--aggressive')) {
    raise('注意')
    reasons.push('gc --prune=now 会立刻清掉悬空对象，reflog 之外的东西彻底没了')
  }

  if (sub === 'checkout' || sub === 'restore') {
    if (has('-f') || rest.some((token) => token === '--' || token.startsWith('--source'))) {
      raise('注意')
      reasons.push('恢复文件会覆盖工作区里未提交的改动')
      recovery.push('覆盖前先 git stash 或复制一份文件')
    }
  }

  if (sub === 'commit' && has('--amend')) {
    raise('注意')
    reasons.push('--amend 会替换最近一次提交；如果它已推送，再推需要 --force')
    recovery.push('amend 前的提交在 git reflog 里还能找到')
  }

  if (sub === 'rm' && has('-r')) {
    raise('注意')
    reasons.push('rm -r 会同时删除工作区文件，不只是索引')
    recovery.push('只想停止跟踪请用 git rm --cached')
  }

  if (sub === 'push' && has('-u', '--set-upstream')) {
    warnings.push('-u 只是建立跟踪关系，不改变历史')
  }

  if (!reasons.length) recovery.push('这条命令只读或影响范围可控，没有明显的数据丢失风险')

  const summaryMap: Record<string, string> = {
    add: '把改动放进暂存区，等待被提交。',
    commit: '生成一次新提交，把暂存区固化成历史。',
    push: '把本地提交同步到远程仓库。',
    pull: '先下载远端更新，再合并（或 rebase）到当前分支。',
    reset: '移动分支指针，按参数决定是否顺带重置暂存区和工作区。',
    rebase: '把当前分支的提交搬到新基点上，历史会被重写。',
    merge: '把另一条历史并入当前分支，产生合并提交或快进。',
    revert: '用一个反向提交抵消指定提交，历史保持不变。',
    stash: '把未提交改动收进 stash 列表，工作区回到干净状态。',
    clean: '删除未被跟踪的文件。',
  }
  const summary = summaryMap[sub] ?? '执行 ' + sub + ' 子命令：' + (subExplain ?? '未知语义')

  return { parts, summary, risk: { level, reasons, recovery }, warnings: [...new Set(warnings)] }
}
