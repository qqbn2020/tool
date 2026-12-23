/**
 * CSS 选择器 → XPath → 自动化定位代码。
 * 手写选择器解析，覆盖 #id .class [attr=…] 组合器与常见伪类，不做完整 CSS 规范。
 */

export interface Step {
  selector: string
  combinator: '' | ' ' | '>' | '+' | '~'
  xpath: string
}

export interface LocatorResult {
  xpath: string
  steps: Step[]
  code: { key: string; label: string; code: string }[]
  warnings: string[]
}

const quote = (value: string): string => (value.includes("'") ? '"' + value + '"' : "'" + value + "'")

/** 按组合器切分，尊重 [] () 与引号 */
export function splitSelector(selector: string): { parts: string[]; combinators: ('' | ' ' | '>' | '+' | '~')[] } {
  const parts: string[] = []
  const combinators: ('' | ' ' | '>' | '+' | '~')[] = []
  let buffer = ''
  let depthBracket = 0
  let depthParen = 0
  let quoteChar = ''
  let pendingCombinator: '' | ' ' | '>' | '+' | '~' = ''
  let trailingCombinator = false

  const pushPart = (combinator: '' | ' ' | '>' | '+' | '~') => {
    const text = buffer.trim()
    if (!text) return false
    parts.push(text)
    combinators.push(parts.length === 1 ? '' : combinator || ' ')
    buffer = ''
    return true
  }

  for (let i = 0; i < selector.length; i += 1) {
    const char = selector[i] as string
    if (quoteChar) {
      buffer += char
      if (char === quoteChar) quoteChar = ''
      continue
    }
    if (char === '"' || char === "'") {
      quoteChar = char
      buffer += char
      continue
    }
    if (char === '[') depthBracket += 1
    if (char === ']') depthBracket -= 1
    if (char === '(') depthParen += 1
    if (char === ')') depthParen -= 1
    if (depthBracket < 0 || depthParen < 0) throw new Error('括号不配对：' + selector)
    if (depthBracket || depthParen) {
      buffer += char
      continue
    }
    if (char === '>' || char === '+' || char === '~') {
      pushPart(pendingCombinator)
      pendingCombinator = char
      trailingCombinator = true
      continue
    }
    if (/\s/.test(char)) {
      if (pushPart(pendingCombinator)) pendingCombinator = ' '
      continue
    }
    trailingCombinator = false
    buffer += char
  }
  if (quoteChar) throw new Error('引号没有闭合：' + selector)
  if (depthBracket || depthParen) throw new Error('括号不配对：' + selector)
  pushPart(pendingCombinator)
  if (trailingCombinator) throw new Error('选择器不能以组合器结尾：' + selector)
  if (!parts.length) throw new Error('选择器是空的')
  return { parts, combinators }
}

interface Compound {
  tag: string
  predicates: string[]
}

const convertAttribute = (expr: string): string => {
  const match = expr.match(/^\[\s*([-\w:]+)\s*(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]*)))?\s*(\s[iIsS])?\s*\]$/)
  if (!match) throw new Error('无法解析属性选择器：' + expr)
  const [, name, op, dq, sq, bare, flag] = match
  const value = dq ?? sq ?? bare ?? ''
  if (flag) throw new Error('属性选择器的大小写标志 ' + flag.trim() + ' 在 XPath 1.0 里没有等价写法，请改用 translate()')
  if (!op) return '@' + name
  const lhs = '@' + name
  switch (op) {
    case '=':
      return lhs + '=' + quote(value)
    case '^=':
      return 'starts-with(' + lhs + ',' + quote(value) + ')'
    case '$=':
      return 'substring(' + lhs + ', string-length(' + lhs + ') - ' + Math.max(value.length - 1, 0) + ')=' + quote(value)
    case '*=':
      return 'contains(' + lhs + ',' + quote(value) + ')'
    case '~=':
      return "contains(concat(' ',normalize-space(" + lhs + "),' ')," + quote(' ' + value + ' ') + ')'
    case '|=':
      return '(' + lhs + '=' + quote(value) + ' or starts-with(' + lhs + ',' + quote(value + '-') + '))'
    default:
      throw new Error('不支持的属性运算符：' + op)
  }
}

const convertNot = (inner: string): string => {
  const parsed = parseCompound(inner.trim())
  const conditions: string[] = []
  if (parsed.tag !== '*') conditions.push('self::' + parsed.tag)
  conditions.push(...parsed.predicates)
  return 'not(' + (conditions.join(' and ') || 'false()') + ')'
}

const parseCompound = (compound: string): Compound => {
  let tag = '*'
  const predicates: string[] = []
  let index = 0
  const tagMatch = compound.match(/^([A-Za-z][-\w]*|\*)/)
  if (tagMatch) {
    tag = tagMatch[1] as string
    index = tag.length
  }
  while (index < compound.length) {
    const char = compound[index]
    if (char === '#') {
      const match = compound.slice(index).match(/^#([-\w]+)/)
      if (!match) throw new Error('id 选择器不完整：' + compound)
      predicates.push('@id=' + quote(match[1] as string))
      index += (match[0] as string).length
      continue
    }
    if (char === '.') {
      const match = compound.slice(index).match(/^\.([-\w]+)/)
      if (!match) throw new Error('class 选择器不完整：' + compound)
      predicates.push("contains(concat(' ',normalize-space(@class),' ')," + quote(' ' + (match[1] as string) + ' ') + ')')
      index += (match[0] as string).length
      continue
    }
    if (char === '[') {
      let cursor = index + 1
      let quoteChar = ''
      while (cursor < compound.length) {
        const c = compound[cursor] as string
        if (quoteChar) {
          if (c === quoteChar) quoteChar = ''
        } else if (c === '"' || c === "'") quoteChar = c
        else if (c === ']') break
        cursor += 1
      }
      if (cursor >= compound.length) throw new Error('属性选择器没有闭合：' + compound)
      predicates.push(convertAttribute(compound.slice(index, cursor + 1)))
      index = cursor + 1
      continue
    }
    if (char === ':') {
      const pseudo = compound.slice(index).match(/^:([-\w]+)(\(([^)]*)\))?/)
      if (!pseudo) throw new Error('伪类写法不完整：' + compound)
      const name = (pseudo[1] ?? '').toLowerCase()
      const arg = pseudo[3]
      switch (name) {
        case 'first-child':
          predicates.push('position()=1')
          break
        case 'last-child':
          predicates.push('position()=last()')
          break
        case 'nth-child': {
          const value = (arg ?? '').trim()
          if (!/^\d+$/.test(value)) throw new Error('目前只支持 :nth-child(数字)，如 :nth-child(2)')
          predicates.push('position()=' + value)
          break
        }
        case 'nth-of-type': {
          const value = (arg ?? '').trim()
          if (!/^\d+$/.test(value)) throw new Error('目前只支持 :nth-of-type(数字)')
          predicates.push('position()=' + value)
          break
        }
        case 'not':
          predicates.push(convertNot(arg ?? ''))
          break
        case 'first-of-type':
        case 'last-of-type':
          predicates.push(name === 'first-of-type' ? 'position()=1' : 'position()=last()')
          break
        default:
          throw new Error('伪类 :' + name + ' 只作用于交互状态，静态 XPath 没有等价写法')
      }
      index += (pseudo[0] as string).length
      continue
    }
    if (/[>+~\s]/.test(char)) break
    throw new Error('无法识别的字符 “' + char + '”，可能是选择器语法有误')
  }
  return { tag, predicates }
}

const stepToXpath = (compound: string, combinator: Step['combinator']): string => {
  const { tag, predicates } = parseCompound(compound)
  const axis =
    combinator === '>' ? '/' : combinator === '+' ? '/following-sibling::*[1]/self::' : combinator === '~' ? '/following-sibling::' : '//'
  const node = axis === '/following-sibling::*[1]/self::' ? tag : tag
  const body = predicates.length ? '[' + predicates.join(' and ') + ']' : ''
  return axis + node + body
}

export function cssToXpath(selector: string): LocatorResult {
  const cleaned = selector.trim()
  if (!cleaned) throw new Error('选择器是空的')
  if (cleaned.length > 2000) throw new Error('选择器过长')
  const { parts, combinators } = splitSelector(cleaned)
  const warnings: string[] = []

  const steps: Step[] = parts.map((part, index) => {
    const combinator = (index === 0 ? '' : combinators[index]) as Step['combinator']
    let xpath = stepToXpath(part, combinator)
    if (index === 0) xpath = xpath.replace(/^\/\//, '//')
    if (/:(nth-child|nth-of-type|first-of-type|last-of-type)/.test(part)) {
      warnings.push(':nth-child / :nth-of-type 在 XPath 里用 position() 近似，遇到文本节点或注释节点时结果可能与浏览器不同')
    }
    return { selector: part, combinator, xpath }
  })

  const xpath = steps.map((step) => step.xpath).join('')
  if (/position\(\)/.test(xpath)) warnings.push('含 position() 的步骤在嵌套层级里可能偏移，建议先用 :nth-of-type 思路验证')

  const code = [
    {
      key: 'playwright',
      label: 'Playwright (JS)',
      code: `const el = page.locator(${JSON.stringify(cleaned)})\n// 等价的 XPath 写法\nconst elByXpath = page.locator(${JSON.stringify('xpath=' + xpath)})\nawait elByXpath.click()`,
    },
    {
      key: 'puppeteer',
      label: 'Puppeteer (JS)',
      code: `const el = await page.$(${JSON.stringify(cleaned)})\n// XPath 需要 ::-p-xpath 前缀（Puppeteer 21+）\nconst elByXpath = await page.$(${JSON.stringify('::-p-xpath(' + xpath + ')')})`,
    },
    {
      key: 'selenium-py',
      label: 'Selenium (Python)',
      code: `from selenium.webdriver.common.by import By\n\nel = driver.find_element(By.CSS_SELECTOR, ${JSON.stringify(cleaned)})\nel_xpath = driver.find_element(By.XPATH, ${JSON.stringify(xpath)})\nel_xpath.click()`,
    },
    {
      key: 'selenium-js',
      label: 'Selenium (JS)',
      code: `const { By } = require('selenium-webdriver')\n\nconst el = await driver.findElement(By.css(${JSON.stringify(cleaned)}))\nconst elByXpath = await driver.findElement(By.xpath(${JSON.stringify(xpath)}))`,
    },
    {
      key: 'php',
      label: 'PHP DOMXPath',
      code: `$xpath = new DOMXPath($dom);\n$nodes = $xpath->query(${quote(xpath)});\nforeach ($nodes as $node) {\n    echo $node->textContent;\n}`,
    },
  ]

  return { xpath, steps, code, warnings: [...new Set(warnings)] }
}
