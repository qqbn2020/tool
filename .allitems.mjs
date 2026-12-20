import fs from 'node:fs'
const txt = fs.readFileSync('C:/Users/admin/Desktop/网页工具大全.txt', 'utf8')
const items = []
let cat = ''
const CN = { 一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10 }
for (const line of txt.split(/\r?\n/)) {
  const cm = line.match(/^【([^】]+)】/)
  if (cm) { cat = cm[1]; continue }
  const im = line.match(/^\s*(\d+)\.\s*(.+?)\s*——/)
  if (im) items.push([cat, Number(im[1]), im[2].trim()])
}
fs.writeFileSync('C:/dev/ai/tool/.allitems.txt', items.map(x => x.join('|')).join('\n'), 'utf8')
console.log('共', items.length, '条')
