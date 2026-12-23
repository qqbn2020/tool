/**
 * 正则方言兼容检查：识别语法特征，并对照各语言引擎的支持情况。
 * 只做静态特征识别，不执行正则。
 */

export type Engine = 'JS' | 'Python' | 'PHP/PCRE' | 'Go' | 'POSIX'

export const ENGINES: { key: Engine; label: string; note: string }[] = [
  { key: 'JS', label: 'JS (ECMAScript)', note: '浏览器与 Node，2018 年后支持命名分组与后行断言' },
  { key: 'Python', label: 'Python re', note: '命名分组用 (?P<name>)，后行断言要求定长' },
  { key: 'PHP/PCRE', label: 'PHP preg (PCRE2)', note: '语法最宽松，递归、占有量词、条件分组都支持' },
  { key: 'Go', label: 'Go regexp (RE2)', note: '保证线性时间，不支持后行断言与反向引用' },
  { key: 'POSIX', label: 'POSIX ERE', note: 'grep -E / sed -E，只有最基本的语法' },
]

type Support = 'ok' | 'warn' | 'no'

interface Feature {
  id: string
  label: string
  sample: string
  support: Record<Engine, Support>
  note: string
  /** 兼容写法建议 */
  suggest?: string
}

const F = (
  id: string,
  label: string,
  sample: string,
  support: Record<Engine, Support>,
  note: string,
  suggest?: string,
): Feature => ({ id, label, sample, support, note, suggest })

const FEATURES: Feature[] = [
  F(
    'named-js',
    '命名分组 (?<name>…)',
    '(?<year>\\d{4})',
    { JS: 'ok', Python: 'no', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'JS / PHP 用 (?<name>)，Python 和 Go 用 (?P<name>)',
    '想让 Python 也能跑：改写成 (?P<year>\\d{4})，PHP 与 PCRE2 同样接受这种写法',
  ),
  F(
    'named-python',
    '命名分组 (?P<name>…)',
    '(?P<year>\\d{4})',
    { JS: 'no', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'ok', POSIX: 'no' },
    'Python / Go / PCRE 支持的写法，JS 不支持',
    '若目标含 JS：改写成 (?<year>\\d{4})；两边都要时只能各写一份',
  ),
  F(
    'lookbehind',
    '后行断言 (?<=…) / (?<!…)',
    '(?<=￥)\\d+',
    { JS: 'ok', Python: 'warn', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'Python 要求后行断言里的长度固定；Go 完全不支持',
    'Go 里改用「先匹配整段再取子分组」的方式，例如 (?:￥)(\\d+)',
  ),
  F(
    'lookahead',
    '前行断言 (?=…) / (?!…)',
    '(?=.*\\d)',
    { JS: 'ok', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'ok', POSIX: 'no' },
    '主流引擎都支持，POSIX ERE 没有断言概念',
  ),
  F(
    'atomic',
    '原子分组 (?>…)',
    '(?>a+)b',
    { JS: 'no', Python: 'warn', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'Python 3.11+ 才支持原子分组，JS 与 Go 不支持',
    'JS 里用 (?=(a+))\\1b 之类的写法模拟，或者调整量词避免回溯',
  ),
  F(
    'possessive',
    '占有量词 *+ ++ ?+',
    'a*+b',
    { JS: 'no', Python: 'warn', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'PCRE 独占，Python 3.11+ 才支持；JS 与 Go 不支持',
    '去掉 + 改为普通量词，或用原子分组表达同样的「不回溯」意图',
  ),
  F(
    'backref',
    '反向引用 \\1',
    '(a)\\1',
    { JS: 'ok', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'Go 的 RE2 引擎为保证线性时间不支持反向引用',
    'Go 里改用两次匹配或代码层比较，不要用 \\1',
  ),
  F(
    'named-backref',
    '命名反向引用 \\k<name>',
    '(?<x>a)\\k<x>',
    { JS: 'ok', Python: 'no', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'Python 用 (?P=name) 表达同样的意思',
    'Python 改写：(?P<x>a)(?P=x)',
  ),
  F(
    'inline-flag',
    '内联选项 (?i) / (?i:…)',
    '(?i)abc',
    { JS: 'no', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'ok', POSIX: 'no' },
    'JS 只能用末尾的 flags 或构造函数的第二个参数',
    'JS 改写：/abc/i，或者只在局部范围需要时拆成两段匹配',
  ),
  F(
    'free-spacing',
    '忽略空白 x 选项',
    'a b  # 注释',
    { JS: 'no', Python: 'warn', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'JS 没有 x 选项；Python 的 re.X 可用但写法不同',
    'JS 里手动删掉空白与注释',
  ),
  F(
    'unicode-prop',
    'Unicode 属性 \\p{L}',
    '\\p{Script=Han}',
    { JS: 'warn', Python: 'no', 'PHP/PCRE': 'warn', Go: 'ok', POSIX: 'no' },
    'JS 需要 u 标志，PHP 需要 u 修饰符；Python re 不支持 \\p',
    'Python 改用 regex 第三方库，或换成显式的字符范围',
  ),
  F(
    'posix-class',
    'POSIX 字符类 [[:alpha:]]',
    '[[:alpha:]]+',
    { JS: 'no', Python: 'no', 'PHP/PCRE': 'ok', Go: 'ok', POSIX: 'ok' },
    '只在 POSIX 与 PCRE/RE2 的部分模式下可用，JS/Python 不认',
    'JS/Python 改写：[A-Za-z]+（注意这只覆盖 ASCII）',
  ),
  F(
    'conditional',
    '条件分组 (?(1)…)',
    '(a)?(?(1)b|c)',
    { JS: 'no', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    'PCRE 与 Python 支持，其它引擎没有',
    '拆成两条正则分别判断',
  ),
  F(
    'recursion',
    '递归 (?R) / (?1)',
    '\\((?:[^()]|(?R))*\\)',
    { JS: 'no', Python: 'no', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    '只有 PCRE 支持递归',
    '嵌套结构改用栈式解析器，正则本身无法表达任意深度',
  ),
  F(
    'anchor-abs',
    '绝对锚点 \\A \\z \\Z',
    '\\Aabc\\z',
    { JS: 'no', Python: 'ok', 'PHP/PCRE': 'ok', Go: 'ok', POSIX: 'no' },
    'JS 只有 ^ $（且不带 m 时等价于整串）',
    'JS 改写：^abc$（注意多行模式差异）',
  ),
  F(
    'pcre-ext',
    'PCRE 扩展 \\K \\R \\h',
    '\\R',
    { JS: 'no', Python: 'no', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    '这些是 PCRE 扩展简写，其它引擎不认',
    '\\R 可用 (?:\\r\\n|\\n|\\r) 替代',
  ),
  F(
    'comment-group',
    '注释分组 (?#…)',
    '(?#说明)a',
    { JS: 'no', Python: 'no', 'PHP/PCRE': 'ok', Go: 'no', POSIX: 'no' },
    '只有 PCRE 支持',
    '直接删掉注释，改在代码里写说明',
  ),
  F(
    'dotall',
    '点号匹配换行 s 标志',
    'a.b',
    { JS: 'warn', Python: 'warn', 'PHP/PCRE': 'warn', Go: 'warn', POSIX: 'no' },
    '各语言写法不同：JS /a.b/s、Python re.S、PHP /s、Go (?s)',
  ),
  F(
    'unicode-digit',
    '\\d 的 Unicode 语义',
    '\\d+',
    { JS: 'warn', Python: 'warn', 'PHP/PCRE': 'warn', Go: 'warn', POSIX: 'warn' },
    'JS 的 \\d 只匹配 ASCII 0-9；Python 默认按 Unicode 数字；PHP 需加 u 修饰符；Go 只匹配 ASCII',
    '需要跨语言一致就用 [0-9] 明确表达',
  ),
]

const has = (pattern: string, regex: RegExp): boolean => regex.test(pattern)

const DETECTORS: { id: string; test: (pattern: string) => boolean }[] = [
  { id: 'named-js', test: (p) => has(p, /\(\?<[A-Za-z_]/) },
  { id: 'named-python', test: (p) => has(p, /\(\?P<[A-Za-z_]/) },
  { id: 'lookbehind', test: (p) => has(p, /\(\?<[=!]/) },
  { id: 'lookahead', test: (p) => has(p, /\(\?[=!](?![<!])/) },
  { id: 'atomic', test: (p) => has(p, /\(\?>/) },
  { id: 'possessive', test: (p) => has(p, /(?:\*|\+|\?|\{\d+(?:,\d*)?\})\+/) },
  { id: 'backref', test: (p) => has(p, /(^|[^\\])\\[1-9]/) },
  { id: 'named-backref', test: (p) => has(p, /\\k<[A-Za-z_]/) || has(p, /\(\?P=/) },
  { id: 'inline-flag', test: (p) => has(p, /\(\?[imsxu]+[:)]/) },
  { id: 'unicode-prop', test: (p) => has(p, /\\[pP]\{/) },
  { id: 'posix-class', test: (p) => has(p, /\[\[:[a-z]+:\]\]/) },
  { id: 'conditional', test: (p) => has(p, /\(\?\(/) },
  { id: 'recursion', test: (p) => has(p, /\(\?R\)|\(\?\d+\)/) },
  { id: 'anchor-abs', test: (p) => has(p, /\\[AzZ]/) },
  { id: 'pcre-ext', test: (p) => has(p, /\\[KRhHvV]/) },
  { id: 'comment-group', test: (p) => has(p, /\(\?#/) },
  { id: 'unicode-digit', test: (p) => has(p, /\\[dws]/) },
]

export interface DialectIssue {
  feature: Feature
  engines: Engine[]
}

export interface EngineVerdict {
  engine: Engine
  label: string
  note: string
  level: '可直接用' | '需注意' | '不兼容'
  issues: string[]
}

export interface RegexDialectResult {
  pattern: string
  flags: string
  features: Feature[]
  verdicts: EngineVerdict[]
  suggestions: string[]
  jsSyntaxError: string | null
  warnings: string[]
}

/** 去掉 /…/ 包裹与末尾 flags，也接受纯 pattern */
export function splitPattern(input: string): { pattern: string; flags: string } {
  const trimmed = input.trim()
  if (trimmed.startsWith('/')) {
    let end = -1
    for (let i = trimmed.length - 1; i > 0; i -= 1) {
      if (trimmed[i] !== '/') continue
      let backslashes = 0
      let cursor = i - 1
      while (trimmed[cursor] === '\\') {
        backslashes += 1
        cursor -= 1
      }
      if (backslashes % 2 === 0) {
        end = i
        break
      }
    }
    if (end > 0) {
      const tail = trimmed.slice(end + 1)
      if (/^[a-z]*$/.test(tail)) return { pattern: trimmed.slice(1, end), flags: tail }
    }
  }
  return { pattern: trimmed, flags: '' }
}

export function analyzeRegexDialect(input: string): RegexDialectResult {
  const { pattern, flags } = splitPattern(input)
  if (!pattern) throw new Error('正则内容是空的')
  if (pattern.length > 5000) throw new Error('正则超过 5000 字符，请精简后再检查')

  const warnings: string[] = []
  const features = FEATURES.filter((feature) => {
    const detector = DETECTORS.find((item) => item.id === feature.id)
    if (!detector) return false
    return detector.test(pattern)
  })

  if (flags.includes('x')) {
    const freeSpacing = FEATURES.find((feature) => feature.id === 'free-spacing')
    if (freeSpacing && !features.includes(freeSpacing)) features.push(freeSpacing)
  }
  if (flags.includes('s')) {
    const dotall = FEATURES.find((feature) => feature.id === 'dotall')
    if (dotall && !features.includes(dotall)) features.push(dotall)
  }
  if (flags.includes('u')) {
    const prop = FEATURES.find((feature) => feature.id === 'unicode-prop')
    if (prop && !features.includes(prop) && /\\[pP]\{/.test(pattern)) features.push(prop)
  }

  let jsSyntaxError: string | null = null
  try {
    new RegExp(pattern, flags.replace(/[^gimsuy]/g, ''))
  } catch (err) {
    jsSyntaxError = err instanceof Error ? err.message : '语法错误'
    warnings.push('JS 自身无法编译这条正则：' + jsSyntaxError)
  }

  const verdicts: EngineVerdict[] = ENGINES.map((engine) => {
    const issues: string[] = []
    let level: EngineVerdict['level'] = '可直接用'
    features.forEach((feature) => {
      const support = feature.support[engine.key]
      if (support === 'no') {
        level = '不兼容'
        issues.push('不支持 ' + feature.label)
      } else if (support === 'warn' && level !== '不兼容') {
        level = '需注意'
        issues.push(feature.label + '：' + feature.note)
      }
    })
    return { engine: engine.key, label: engine.label, note: engine.note, level, issues }
  })

  const suggestions = [...new Set(features.map((feature) => feature.suggest).filter((item): item is string => Boolean(item)))]

  if (!features.length) warnings.push('没有识别到任何方言相关语法，这条正则属于各引擎通用的基础语法')

  return { pattern, flags, features, verdicts, suggestions, jsSyntaxError, warnings }
}
