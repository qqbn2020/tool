import fs from 'node:fs'
import path from 'node:path'

const TOOLS_DIR = path.resolve('C:/dev/ai/tool/src/tools')
const txt = fs.readFileSync('C:/Users/admin/Desktop/网页工具大全.txt', 'utf8')

const grab = (src, re) => { const m = src.match(re); return m ? m[1] : '' }
const done = []
for (const d of fs.readdirSync(TOOLS_DIR, { withFileTypes: true }).filter(d => d.isDirectory())) {
  const f = path.join(TOOLS_DIR, d.name, 'meta.ts')
  if (!fs.existsSync(f)) continue
  const src = fs.readFileSync(f, 'utf8')
  const kwRaw = grab(src, /keywords:\s*\[([^\]]*)\]/)
  const kw = (kwRaw.match(/'([^']*)'/g) || []).map(s => s.slice(1, -1))
  done.push({
    id: grab(src, /\bid:\s*'([^']+)'/),
    name: grab(src, /\bname:\s*'([^']+)'/),
    cat: grab(src, /\bcategory:\s*'([^']+)'/),
    desc: grab(src, /\bdescription:\s*'([^']+)'/),
    kw,
  })
}

// 解析清单条目
const items = []
let curCat = ''
for (const line of txt.split(/\r?\n/)) {
  const cm = line.match(/^【(.+?)】/)
  if (cm) { curCat = cm[1]; continue }
  const im = line.match(/^\s*(\d+)\.\s*(.+?)\s*——/)
  if (im) items.push({ cat: curCat, n: Number(im[1]), name: im[2].trim() })
}

const norm = s => String(s).toLowerCase().replace(/[\s（）()·\/、，,：:。\-]/g, '')
const bigrams = s => {
  const t = norm(s); const set = new Set()
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2))
  if (t.length === 1) set.add(t)
  return set
}
// 每个已做工具的匹配文本
const doneDocs = done.map(t => ({
  t,
  bg: bigrams([t.id, t.name, t.desc, ...t.kw].join(' ')),
  text: norm([t.id, t.name, t.desc, ...t.kw].join(' ')),
}))

const scored = items.map(it => {
  const bg = bigrams(it.name)
  let best = 0, bestT = null
  for (const d of doneDocs) {
    let hit = 0
    for (const g of bg) if (d.bg.has(g)) hit++
    const score = bg.size ? hit / bg.size : 0
    if (score > best) { best = score; bestT = d.t }
  }
  return { ...it, score: best, best: bestT }
})

// 阈值：>=0.62 视为已做
const un = scored.filter(x => x.score < 0.62).sort((a, b) => a.score - b.score)

console.log(`已做工具: ${done.length}`)
console.log(`清单条目: ${items.length}`)
console.log(`疑似未做(score<0.62): ${un.length}`)
console.log('\n=== 按分类统计疑似未做 ===')
const byCat = {}
for (const x of un) (byCat[x.cat] ||= []).push(x)
for (const [cat, arr] of Object.entries(byCat)) console.log(`${cat}: ${arr.length}`)

console.log('\n=== 明细 ===')
for (const x of un) {
  console.log(`[${x.cat}] ${x.name}  (best=${x.score.toFixed(2)} ${x.best?.id || ''})`)
}
