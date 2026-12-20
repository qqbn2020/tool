import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const names = text.split(/[\s,;=()]+/).filter((x) => /^[a-zA-Z_$][\w$]*$/.test(x))
      const issues = names.filter((n) => /^[A-Z]/.test(n) && !/^[A-Z_]+$/.test(n) && n.length > 1 && n === n.toUpperCase())
      const styles = { camelCase: names.filter((n) => /^[a-z][a-zA-Z0-9]*$/.test(n)).length, snake_case: names.filter((n) => /^[a-z][a-z0-9_]*$/.test(n) && n.includes('_')).length, PascalCase: names.filter((n) => /^[A-Z][a-zA-Z0-9]*$/.test(n)).length }
      return `识别标识符: ${names.length}\ncamelCase: ${styles.camelCase}\nsnake_case: ${styles.snake_case}\nPascalCase: ${styles.PascalCase}\n\n可疑全大写变量: ${issues.slice(0, 20).join(', ') || '无'}`
    }

export default function Tool() {
  return <TextTool description='检查变量名是否符合常见命名规范。' fields={fields} transform={transform} />
}
