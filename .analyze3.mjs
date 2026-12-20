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

const items = []
let curCat = ''
for (const line of txt.split(/\r?\n/)) {
  const cm = line.match(/^【(.+?)】/)
  if (cm) { curCat = cm[1]; continue }
  const im = line.match(/^\s*(\d+)\.\s*(.+?)\s*——/)
  if (im) items.push({ cat: curCat, n: Number(im[1]), name: im[2].trim() })
}

const norm = s => String(s).toLowerCase().replace(/[\s（）()·\/、，,：:。\-]/g, '')
const bg = s => { const t = norm(s), set = new Set(); for (let i=0;i<t.length-1;i++) set.add(t.slice(i,i+2)); return set }

const docs = done.map(t => ({ t, bg: bg([t.id,t.name,t.desc,...t.kw].join(' ')), text: norm([t.id,t.name,t.desc,...t.kw].join(' ')) }))

// 明确做不到/已声明略过的关键词（模型/字库/编解码库/联网/硬件）
const SKIP = /抠图|超分|OCR|人脸|拼音|繁简|繁体|简体|PDF|二维码|条码识别|音视频|录音|麦克风|摄像头|zip|打包|背景虚化|风格迁移|上色|图像描述|姿态|手势|目标检测|图像分类|手写数字|分割|降噪|变声|听辨|跟读|翻译|联网|需联网|地图|天气|汇率|IP归属|OCR|语音识别|语音转|实时|对讲|抽奖转盘|虚拟钢琴|鼓机|白板|线框|画作|点阵画|拼字画|万花筒|烟花|粒子|流沙|沙画|分形|生命游戏|全息|3D|视频/

const scored = items.map(it => {
  const b = bg(it.name)
  let best = 0
  for (const d of docs) { let hit=0; for (const g of b) if (d.bg.has(g)) hit++; const s=b.size?hit/b.size:0; if (s>best) best=s }
  // 额外：任何 done 名/关键词被清单名包含，或反之
  for (const t of done) {
    const n = norm(t.name)
    if (n.length>=3 && (norm(it.name).includes(n) || n.includes(norm(it.name)))) best = Math.max(best, 0.85)
    for (const k of t.kw) if (k.length>=4 && norm(it.name).includes(norm(k))) best = Math.max(best, 0.8)
  }
  return { ...it, score: best, doable: !SKIP.test(it.name) }
})

const cand = scored.filter(x => x.score < 0.42 && x.doable)
console.log(`已做=${done.length} 清单=${items.length} 可做候选(score<0.55且非略过)=${cand.length}\n`)
const byCat = {}
for (const x of cand) (byCat[x.cat] ||= []).push(x)
for (const [cat, arr] of Object.entries(byCat)) {
  console.log(`\n【${cat}】(${arr.length})`)
  for (const x of arr) console.log(`  ${x.name}`)
}
