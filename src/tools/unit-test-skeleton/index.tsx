import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'framework', label: '框架', def: 'jest', options: [{"value":"jest","label":"Jest"},{"value":"vitest","label":"Vitest"},{"value":"mocha","label":"Mocha"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const fns = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x)
      const imp = v.framework === 'jest' ? "const { test, expect } = require('@jest/globals')" : v.framework === 'vitest' ? "import { test, expect } from 'vitest'" : "const { describe, it } = require('mocha')"
      return imp + '\n\n' + fns.map((fn) => `test('${fn} 应正确工作', () => {\n  // TODO: 准备输入与期望值\n  // const result = ${fn}(/* args */)\n  // expect(result).toBe(/* expected */)\n})`).join('\n\n')
    }

export default function Tool() {
  return <TextTool description='根据函数名生成测试代码骨架。' fields={fields} transform={transform} />
}
