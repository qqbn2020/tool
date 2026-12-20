import fs from 'node:fs'
import path from 'node:path'
const TOOLS_DIR = path.resolve('C:/dev/ai/tool/src/tools')

// ---- 已做工具 ----
const grab = (s, r) => (s.match(r) || [])[1] || ''
const done = []
for (const x of fs.readdirSync(TOOLS_DIR).filter(x => fs.existsSync(path.join(TOOLS_DIR, x, 'meta.ts')))) {
  const s = fs.readFileSync(path.join(TOOLS_DIR, x, 'meta.ts'), 'utf8')
  const kwRaw = grab(s, /keywords:\s*\[([^\]]*)\]/)
  const kw = (kwRaw.match(/'([^']*)'/g) || []).map(s => s.slice(1, -1))
  done.push({ id: grab(s, /\bid:\s*'([^']+)'/), name: grab(s, /\bname:\s*'([^']+)'/), desc: grab(s, /\bdescription:\s*'([^']+)'/), kw })
}

// ---- 清单条目 ----
const txt = fs.readFileSync('C:/Users/admin/Desktop/网页工具大全.txt', 'utf8')
const items = []
let cat = ''
for (const line of txt.split(/\r?\n/)) {
  const cm = line.match(/^【([^】]+)】/)
  if (cm) { cat = cm[1]; continue }
  const im = line.match(/^\s*(\d+)\.\s*(.+?)\s*——/)
  if (im) items.push({ cat, n: Number(im[1]), name: im[2].trim() })
}

const norm = s => String(s).toLowerCase().replace(/[\s（）()·\/、，,：:。\-]/g, '')
const bg = s => { const t = norm(s), set = new Set(); for (let i=0;i<t.length-1;i++) set.add(t.slice(i,i+2)); return set }

function isDone(name) {
  const b = bg(name)
  for (const t of done) {
    const docBg = bg([t.id, t.name, t.desc, ...t.kw].join(' '))
    let hit = 0; for (const g of b) if (docBg.has(g)) hit++
    if (b.size && hit / b.size >= 0.55) return t.id
    const n = norm(t.name), nn = norm(name)
    if (n.length >= 3 && (nn.includes(n) || n.includes(nn))) return t.id
    for (const k of t.kw) if (k.length >= 4 && nn.includes(norm(k))) return t.id
  }
  return null
}

// 真正做不到的：需联网/模型/硬件/字库/编解码库
const SKIP_WORDS = [
  '抠图','超分','OCR','人脸','姿态','手势','目标检测','图像分类','图像描述','风格迁移','图像着色','上色','背景虚化',
  '繁简','拼音','音标转换','笔顺','手写','听写','跟读','朗读','语音识别','语音转文字','听音','听辨','哼唱',
  '翻译','天气预报','空气质量','台风','地震信息','归属','地理位置查询','网速','网络延迟','端口扫描','端口可达',
  '可注册','品牌配色提取','屏幕录制','虚拟背景','摄像头','麦克风','指南针','水平仪','轨迹','位置记录',
  'PDF','EPUB','Word','PPT','ODT','幻灯片','文档转图片','图片转PDF','音视频','视频转码','视频剪辑','视频处理',
  'zip','打包','GIF','动图','WebSocket','WebRTC','DNS','域名解析','端口占用','邮件追踪',
  '模型试验台','图像去噪','图像修复','自动裁切','语音输入','文字转语音','屏幕取色',
  '身份证号生成','银行卡号生成','密码泄露自查','股票','行情','汇率','暴力破解','破解',
]
const skip = name => SKIP_WORDS.some(w => name.includes(w))

const cand = items.filter(it => !isDone(it.name) && !skip(it.name))
console.log(`已做=${done.length} 清单=${items.length} 待做候选=${cand.length}`)
const byCat = {}
for (const x of cand) (byCat[x.cat] ||= []).push(x)
let out = ''
for (const [cat, arr] of Object.entries(byCat)) {
  out += `\n【${cat}】(${arr.length})\n` + arr.map(x => `  ${x.name}`).join('\n') + '\n'
}
fs.writeFileSync('C:/dev/ai/tool/.final-cand.txt', out, 'utf8')
console.log(out.split('\n').filter(l => l.startsWith('【')).join(' '))
