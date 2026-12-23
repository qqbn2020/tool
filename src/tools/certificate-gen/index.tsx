import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadBlob } from '../../shared/lib/svg-export'

interface CertData {
  headline: string
  name: string
  body: string
  org: string
  date: string
  serial: string
}

const FONT = '"Songti SC","SimSun","Microsoft YaHei",serif'
const SANS = '"PingFang SC","Microsoft YaHei",sans-serif'

const W = 2000
const H = 1414

const STYLES = [
  { value: 'gold', label: '描金荣誉证书' },
  { value: 'line', label: '简约细线' },
  { value: 'navy', label: '庄重深蓝' },
]

const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lineHeight: number,
  centerX: number,
  startY: number,
) => {
  const chars = Array.from(text)
  let line = ''
  let y = startY
  chars.forEach((char) => {
    const test = line + char
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, centerX, y)
      y += lineHeight
      line = char
    } else {
      line = test
    }
  })
  if (line) {
    ctx.fillText(line, centerX, y)
    y += lineHeight
  }
  return y
}

const draw = (canvas: HTMLCanvasElement, data: CertData, style: string) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = W
  canvas.height = H

  const palettes: Record<string, { bg: string; bg2: string; frame: string; accent: string; text: string; sub: string }> = {
    gold: { bg: '#fffdf7', bg2: '#fdf6e3', frame: '#c99a2e', accent: '#b8860b', text: '#3b2a12', sub: '#8a6d3b' },
    line: { bg: '#ffffff', bg2: '#f7f8fa', frame: '#9aa4b2', accent: '#2563eb', text: '#111827', sub: '#6b7280' },
    navy: { bg: '#0f1e3d', bg2: '#14264b', frame: '#d4af37', accent: '#d4af37', text: '#f7f4ea', sub: '#c7cfe0' },
  }
  const palette = palettes[style] ?? palettes.gold

  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, palette.bg)
  grad.addColorStop(1, palette.bg2)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // 外框
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 10
  ctx.strokeRect(46, 46, W - 92, H - 92)
  ctx.lineWidth = 2
  ctx.strokeRect(72, 72, W - 144, H - 144)

  // 四角装饰
  const corner = (x: number, y: number, sx: number, sy: number) => {
    ctx.strokeStyle = palette.frame
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x + 26 * sx, y)
    ctx.lineTo(x, y)
    ctx.lineTo(x, y + 26 * sy)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x + 18 * sx, y + 18 * sy, 6, 0, Math.PI * 2)
    ctx.fillStyle = palette.frame
    ctx.fill()
  }
  corner(100, 100, 1, 1)
  corner(W - 100, 100, -1, 1)
  corner(100, H - 100, 1, -1)
  corner(W - 100, H - 100, -1, -1)

  // 水印字
  ctx.save()
  ctx.globalAlpha = style === 'navy' ? 0.06 : 0.05
  ctx.fillStyle = palette.accent
  ctx.font = `700 300px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('荣', W / 2, H / 2 + 120)
  ctx.restore()

  ctx.textAlign = 'center'

  // 标题
  ctx.fillStyle = palette.accent
  ctx.font = `700 96px ${FONT}`
  ctx.fillText(data.headline || '荣誉证书', W / 2, 300)
  ctx.fillStyle = palette.frame
  ctx.fillRect(W / 2 - 150, 332, 300, 3)

  // 授予对象
  ctx.fillStyle = palette.text
  ctx.font = `500 40px ${SANS}`
  ctx.fillText('授予', W / 2, 440)

  ctx.fillStyle = palette.accent
  ctx.font = `700 76px ${FONT}`
  ctx.fillText(data.name || '获奖人姓名', W / 2, 560)
  const nameWidth = Math.min(ctx.measureText(data.name || '获奖人姓名').width + 120, 1100)
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(W / 2 - nameWidth / 2, 592)
  ctx.lineTo(W / 2 + nameWidth / 2, 592)
  ctx.stroke()

  // 正文
  ctx.fillStyle = palette.text
  ctx.font = `400 38px ${SANS}`
  const endY = wrapText(ctx, data.body, 1380, 64, W / 2, 700)

  // 落款
  ctx.textAlign = 'right'
  ctx.fillStyle = palette.text
  ctx.font = `500 34px ${SANS}`
  const orgY = Math.max(endY + 90, 1110)
  ctx.fillText(data.org || '颁发机构', W - 220, orgY)
  ctx.font = `400 30px ${SANS}`
  ctx.fillStyle = palette.sub
  ctx.fillText(data.date || '2026 年 1 月 1 日', W - 220, orgY + 56)

  // 印章位
  ctx.save()
  ctx.globalAlpha = 0.85
  ctx.strokeStyle = '#c0392b'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(W - 300, orgY + 10, 86, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#c0392b'
  ctx.font = `600 22px ${SANS}`
  ctx.textAlign = 'center'
  ctx.fillText('盖章处', W - 300, orgY + 18)
  ctx.restore()

  // 编号
  ctx.textAlign = 'left'
  ctx.fillStyle = palette.sub
  ctx.font = `400 24px ${SANS}`
  if (data.serial) ctx.fillText(`编号：${data.serial}`, 130, H - 130)
}

export default function CertificateTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [data, setData] = useState<CertData>({
    headline: '荣誉证书',
    name: '林一鸣',
    body: '在 2026 年度项目中表现突出，带领团队高质量交付核心系统，为公司创造显著价值，特授予「年度优秀员工」称号，以资鼓励。',
    org: '果果科技有限公司',
    date: '2026 年 12 月 23 日',
    serial: 'GG-2026-017',
  })
  const [style, setStyle] = useState('gold')
  const [batch, setBatch] = useState('')

  const update = (key: keyof CertData, value: string) => setData((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, data, style)
  }, [data, style])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `证书-${data.name || '未命名'}.png`)
    }, 'image/png')
  }

  const downloadBatch = () => {
    const names = batch
      .split(/[\r\n,，、]+/)
      .map((item) => item.trim())
      .filter(Boolean)
    if (names.length === 0 || !canvasRef.current) return
    const canvas = canvasRef.current
    names.forEach((name, index) => {
      setTimeout(() => {
        draw(canvas, { ...data, name, serial: data.serial ? `${data.serial}-${index + 1}` : '' }, style)
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, `证书-${name}.png`)
        }, 'image/png')
        if (index === names.length - 1) {
          setTimeout(() => draw(canvas, data, style), 600)
        }
      }, index * 400)
    })
  }

  return (
    <ToolLayout title="证书奖状生成器" description="A4 横版、带装饰边框与印章位，支持一次批量换名字导出">
      <Panel title="内容">
        <div className="grid2">
          <Field label="证书标题">
            <Input value={data.headline} onChange={(value) => update('headline', value)} placeholder="荣誉证书" />
          </Field>
          <Field label="授予对象">
            <Input value={data.name} onChange={(value) => update('name', value)} placeholder="获奖人姓名" />
          </Field>
          <Field label="颁发机构">
            <Input value={data.org} onChange={(value) => update('org', value)} placeholder="果果科技有限公司" />
          </Field>
          <Field label="日期">
            <Input value={data.date} onChange={(value) => update('date', value)} placeholder="2026 年 12 月 23 日" />
          </Field>
          <Field label="证书编号" hint="可留空">
            <Input value={data.serial} onChange={(value) => update('serial', value)} placeholder="GG-2026-017" />
          </Field>
          <Field label="样式">
            <Select value={style} onChange={setStyle} options={STYLES} />
          </Field>
        </div>
        <Field label="正文" hint="建议 60–90 字，太长会自动换行往下排">
          <TextBox
            value={data.body}
            onChange={(value) => update('body', value)}
            rows={4}
            placeholder="在……中表现突出，特授予……称号，以资鼓励。"
          />
        </Field>
      </Panel>

      <Panel title="预览" action={<Button onClick={download}>下载当前证书</Button>}>
        <canvas ref={canvasRef} style={{ width: '100%', maxWidth: 720, borderRadius: 8, boxShadow: '0 12px 32px rgba(15,23,42,0.2)', display: 'block' }} />
        <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>
          输出 2000×1414 像素，A4 横版比例，打印或贴进公众号都清晰
        </div>
      </Panel>

      <Panel title="批量生成">
        <Field label="名单" hint="一行一个名字，也可以用逗号、顿号分隔">
          <TextBox value={batch} onChange={setBatch} rows={4} placeholder={'张三\n李四\n王五'} />
        </Field>
        <div className="row" style={{ marginTop: 8 }}>
          <Button variant="ghost" onClick={downloadBatch} disabled={!batch.trim()}>
            逐个导出（{batch.split(/[\r\n,，、]+/).filter((item) => item.trim()).length} 张）
          </Button>
          <span className="faint" style={{ fontSize: 12 }}>每张间隔 0.4 秒，避免浏览器拦截连续下载</span>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>正文会自动按宽度换行，不用手动敲回车。</li>
          <li>右下角红色圆圈是盖章位，正式发放前建议套上真实印章。</li>
          <li>批量导出会给编号自动追加序号，方便归档核对。</li>
          <li>需要横版改成竖版，可先用「图片自由裁剪」旋转再导出。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
