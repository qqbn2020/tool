import fs from 'node:fs'
import path from 'node:path'
const d = path.resolve('C:/dev/ai/tool/src/tools')
const grab = (s, r) => (s.match(r) || [])[1] || ''
const out = []
for (const x of fs.readdirSync(d).filter(x => fs.existsSync(path.join(d, x, 'meta.ts')))) {
  const s = fs.readFileSync(path.join(d, x, 'meta.ts'), 'utf8')
  out.push([
    grab(s, /\bid:\s*'([^']+)'/),
    grab(s, /\bname:\s*'([^']+)'/),
    grab(s, /\bcategory:\s*'([^']+)'/),
    grab(s, /order:\s*(\d+)/),
  ].join('|'))
}
out.sort((a, b) => Number(a.split('|')[3]) - Number(b.split('|')[3]))
fs.writeFileSync('C:/dev/ai/tool/.done-list.txt', out.join('\n'), 'utf8')
console.log('已导出', out.length, '个已做工具')
