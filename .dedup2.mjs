import fs from 'node:fs'
import path from 'node:path'
const DIR = path.resolve('C:/dev/ai/tool/src/tools')
const grab = (s, r) => (s.match(r) || [])[1] || ''
const done = []
for (const x of fs.readdirSync(DIR).filter(x => fs.existsSync(path.join(DIR, x, 'meta.ts')))) {
  const s = fs.readFileSync(path.join(DIR, x, 'meta.ts'), 'utf8')
  const kw = (grab(s, /keywords:\s*\[([^\]]*)\]/).match(/'([^']*)'/g) || []).map(z => z.slice(1, -1))
  done.push({ id: grab(s, /\bid:\s*'([^']+)'/), name: grab(s, /\bname:\s*'([^']+)'/), desc: grab(s, /\bdescription:\s*'([^']+)'/), kw })
}
const txt = fs.readFileSync('C:/Users/admin/Desktop/网页工具大全.txt', 'utf8')
const items = []; let cat = ''
for (const line of txt.split(/\r?\n/)) {
  const cm = line.match(/^【([^】]+)】/); if (cm) { cat = cm[1]; continue }
  const im = line.match(/^\s*(\d+)\.\s*(.+?)\s*——/); if (im) items.push({ cat, n: Number(im[1]), name: im[2].trim() })
}
const norm = s => String(s).toLowerCase().replace(/[\s（）()·\/、，,：:。\-–]/g, '')
const bg = s => { const t = norm(s), set = new Set(); for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2)); return set }
const dice = (a, b) => { let hit = 0; for (const g of a) if (b.has(g)) hit++; return a.size + b.size ? (2 * hit) / (a.size + b.size) : 0 }
const itemDocs = items.map(it => ({ it, bg: bg(it.name) }))

// 反向：每个已做工具认领一个清单条目
const claims = []
for (const t of done) {
  const dbg = bg([t.id, t.name, t.desc, ...t.kw].join(' '))
  const nbg = bg(t.name)
  let best = 0, bi = -1
  for (let j = 0; j < itemDocs.length; j++) {
    const ib = itemDocs[j].bg
    const s = Math.max(dice(ib, dbg), dice(ib, nbg))
    const nn = norm(itemDocs[j].it.name), dn = norm(t.name)
    const bonus = (nn.length >= 3 && (nn.includes(dn) || dn.includes(nn))) ? 0.5 : 0
    const sc = s + bonus
    if (sc > best) { best = sc; bi = j }
  }
  claims.push({ t, idx: bi, score: best })
}
claims.sort((a, b) => b.score - a.score)
const usedItem = new Set()
for (const c of claims) if (c.score >= 0.24 && c.idx >= 0 && !usedItem.has(c.idx)) usedItem.add(c.idx)
const cand = items.filter((_, i) => !usedItem.has(i))
console.log(`已做=${done.length} 清单=${items.length} 认领=${usedItem.size} 真实待做=${cand.length}`)
const SKIP = ['抠图','超分','OCR','人脸','姿态','手势','目标检测','图像描述','风格迁移','上色','背景虚化','繁简','拼音','音标','笔顺','手写','听写','跟读','朗读','语音','听音','听辨','哼唱','翻译','天气','空气质量','台风','地震','IP','归属','地理位置','网速','网络延迟','端口扫描','可注册','品牌配色','屏幕录制','虚拟背景','摄像头','麦克风','指南针','水平仪','轨迹','位置记录','PDF','EPUB','Word','PPT','ODT','幻灯片','文档转图片','图片转PDF','音视频','视频','字幕','zip','打包','GIF','动图','WebSocket','WebRTC','DNS','域名解析','端口占用','邮件追踪','模型试验台','图像去噪','图像修复','自动裁切','屏幕取色','身份证号生成','银行卡号生成','密码泄露','股票','行情','汇率','破解','壁纸生成','证件照','水印相机','明信片','红包封面','海报','封面','菜单','优惠券','会员卡','二维码','条码','图标','字体','画板','涂鸦','拼图','头像','表情包','梗图','剪辑','烘焙','食谱','食材','营养','食物','热量查询','卡路里查询','地图','星空','星座位置','行星位置','潮汐','日食','月食']
const skip = n => SKIP.some(w => n.includes(w))
const final = cand.filter(it => !skip(it.name))
console.log(`排除联网/模型/字库/文件类后=${final.length}`)
const byCat = {}; for (const x of final) (byCat[x.cat] ||= []).push(x.name)
let out = ''; for (const [c, a] of Object.entries(byCat)) out += `\n【${c}】(${a.length})\n` + a.map(x => '  ' + x).join('\n') + '\n'
fs.writeFileSync('C:/dev/ai/tool/.dedup2.txt', out, 'utf8')
console.log(out.split('\n').filter(l => l.startsWith('【')).join(' '))
