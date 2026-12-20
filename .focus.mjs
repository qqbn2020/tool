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
const norm = s => String(s).toLowerCase().replace(/[\s（）()·\/、，,：:。\-]/g, '')
const bg = s => { const t = norm(s), set = new Set(); for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2)); return set }
function isDone(name) {
  const b = bg(name)
  for (const t of done) {
    const doc = bg([t.id, t.name, t.desc, ...t.kw].join(' '))
    let h = 0; for (const g of b) if (doc.has(g)) h++
    if (b.size && h / b.size >= 0.5) return t.id
    const n = norm(t.name), nn = norm(name)
    if (n.length >= 3 && (nn.includes(n) || n.includes(nn))) return t.id
    for (const k of t.kw) if (k.length >= 4 && nn.includes(norm(k))) return t.id
  }
  return null
}
const SKIP = ['抠图','超分','OCR','人脸','姿态','手势','目标检测','图像分类','图像描述','风格迁移','上色','背景虚化','繁简','拼音','音标','笔顺','手写','听写','跟读','朗读','语音','听音','听辨','哼唱','翻译','天气','空气质量','台风','地震','IP','归属','地理位置','网速','网络延迟','端口扫描','端口可达','可注册','品牌配色','屏幕录制','虚拟背景','摄像头','麦克风','指南针','水平仪','轨迹','位置记录','PDF','EPUB','Word','PPT','ODT','幻灯片','文档转图片','图片转PDF','音视频','视频','字幕','zip','打包','GIF','动图','WebSocket','WebRTC','DNS','域名解析','端口占用','邮件追踪','模型试验台','图像去噪','图像修复','自动裁切','屏幕取色','身份证号生成','银行卡号生成','密码泄露','股票','行情','汇率','破解','图片','音频','截图','录音','相册','壁纸生成','证件照','水印相机','明信片','红包封面','海报','封面','菜单','优惠券','会员卡','二维码','条码','图标','字体','画板','涂鸦','拼图','头像','表情包','梗图','剪辑','烘焙','食谱','食材','营养','食物','热量查询','卡路里查询','地图','星空','星座位置','行星位置','潮汐','日食','月食']
const skip = n => SKIP.some(w => n.includes(w))
const cand = items.filter(it => !isDone(it.name) && !skip(it.name))
console.log(`待做(聚焦纯计算/生成/查询)=${cand.length}`)
const byCat = {}; for (const x of cand) (byCat[x.cat] ||= []).push(x.name)
let out = ''; for (const [c, a] of Object.entries(byCat)) out += `\n【${c}】(${a.length})\n` + a.map(x => '  ' + x).join('\n') + '\n'
fs.writeFileSync('C:/dev/ai/tool/.focus.txt', out, 'utf8')
console.log(out.split('\n').filter(l => l.startsWith('【')).join(' '))
