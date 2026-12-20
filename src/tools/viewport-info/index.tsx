import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Snapshot {
  width: number
  height: number
  availWidth: number
  availHeight: number
  colorDepth: number
  orientation: string
  innerWidth: number
  innerHeight: number
  clientWidth: number
  clientHeight: number
  dpr: number
  zoom: string
  scrollY: number
  docHeight: number
  dark: boolean
  reducedMotion: boolean
  coarse: boolean
  touch: number
  languages: string
  timezone: string
  ua: string
}

const read = (): Snapshot => ({
  width: window.screen.width,
  height: window.screen.height,
  availWidth: window.screen.availWidth,
  availHeight: window.screen.availHeight,
  colorDepth: window.screen.colorDepth,
  orientation: window.screen.orientation?.type ?? '未知',
  innerWidth: window.innerWidth,
  innerHeight: window.innerHeight,
  clientWidth: document.documentElement.clientWidth,
  clientHeight: document.documentElement.clientHeight,
  dpr: window.devicePixelRatio,
  zoom: window.visualViewport ? (window.visualViewport.scale * 100).toFixed(0) : '100',
  scrollY: Math.round(window.scrollY),
  docHeight: document.documentElement.scrollHeight,
  dark: window.matchMedia('(prefers-color-scheme: dark)').matches,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  coarse: window.matchMedia('(pointer: coarse)').matches,
  touch: navigator.maxTouchPoints ?? 0,
  languages: navigator.languages?.join(', ') ?? navigator.language ?? '未知',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? '未知',
  ua: navigator.userAgent,
})

export default function ViewportInfoTool() {
  const [snap, setSnap] = useState<Snapshot>(read)
  const [ticks, setTicks] = useState(0)
  const toast = useToast()

  useEffect(() => {
    const handler = () => setSnap(read())
    window.addEventListener('resize', handler)
    window.addEventListener('scroll', handler, { passive: true })
    window.addEventListener('orientationchange', handler)
    return () => {
      window.removeEventListener('resize', handler)
      window.removeEventListener('scroll', handler)
      window.removeEventListener('orientationchange', handler)
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSnap(read())
      setTicks((value) => value + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const cssWidth = snap.innerWidth
  const bp = cssWidth < 480 ? '手机' : cssWidth < 768 ? '大手机 / 小平板' : cssWidth < 1024 ? '平板' : cssWidth < 1280 ? '笔记本' : '桌面'

  const report = [
    `屏幕：${snap.width}×${snap.height}（可用 ${snap.availWidth}×${snap.availHeight}，色深 ${snap.colorDepth} bit，方向 ${snap.orientation}）`,
    `视口：inner ${snap.innerWidth}×${snap.innerHeight}，client ${snap.clientWidth}×${snap.clientHeight}`,
    `DPR：${snap.dpr}　缩放：${snap.zoom}%　物理像素：${Math.round(snap.innerWidth * snap.dpr)}×${Math.round(snap.innerHeight * snap.dpr)}`,
    `文档高：${snap.docHeight}px　滚动：${snap.scrollY}px`,
    `偏好：${snap.dark ? '深色' : '浅色'}　动效减省：${snap.reducedMotion ? '是' : '否'}　指针：${snap.coarse ? '触摸' : '精细'}　触点：${snap.touch}`,
    `语言：${snap.languages}　时区：${snap.timezone}`,
    `UA：${snap.ua}`,
  ].join('\n')

  return (
    <ToolLayout title="屏幕与视口信息" description="改窗口、转屏幕、放大页面，这里立刻跟着变，不用开 DevTools">
      <Panel
        title={`当前断点：${bp}`}
        action={<Button variant="ghost" onClick={() => setSnap(read())}>重新读取</Button>}
      >
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 190 }}>屏幕分辨率</td>
              <td className="mono">{snap.width} × {snap.height}</td>
            </tr>
            <tr>
              <td>可用区域</td>
              <td className="mono">{snap.availWidth} × {snap.availHeight}（扣任务栏 / 坞）</td>
            </tr>
            <tr>
              <td>视口（innerWidth × innerHeight）</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{snap.innerWidth} × {snap.innerHeight}</td>
            </tr>
            <tr>
              <td>文档可视区（clientWidth）</td>
              <td className="mono">{snap.clientWidth} × {snap.clientHeight}</td>
            </tr>
            <tr>
              <td>devicePixelRatio</td>
              <td className="mono">{snap.dpr}（物理 {Math.round(snap.innerWidth * snap.dpr)} × {Math.round(snap.innerHeight * snap.dpr)} px）</td>
            </tr>
            <tr>
              <td>页面缩放</td>
              <td className="mono">{snap.zoom}%</td>
            </tr>
            <tr>
              <td>屏幕方向 / 色深</td>
              <td className="mono">{snap.orientation} / {snap.colorDepth} bit</td>
            </tr>
            <tr>
              <td>文档总高 / 已滚动</td>
              <td className="mono">{snap.docHeight}px / {snap.scrollY}px</td>
            </tr>
            <tr>
              <td>主题 / 动效偏好</td>
              <td className="mono">{snap.dark ? 'prefers-color-scheme: dark' : 'light'} / reduced-motion {snap.reducedMotion ? 'on' : 'off'}</td>
            </tr>
            <tr>
              <td>指针类型 / 触点数</td>
              <td className="mono">{snap.coarse ? 'coarse（触摸）' : 'fine（鼠标）'} / {snap.touch}</td>
            </tr>
            <tr>
              <td>语言 / 时区</td>
              <td className="mono">{snap.languages} / {snap.timezone}</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, fontSize: 12.5 }}>每秒自动刷新一次，已刷新 {ticks} 次</p>
      </Panel>

      <Panel
        title="可复制报告"
        action={<Button variant="ghost" onClick={() => copyText(report).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={report} rows={8} />
      </Panel>

      <Panel title="常见断点对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>断点</th>
              <th>宽度</th>
              <th>当前命中</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['sm', 640],
              ['md', 768],
              ['lg', 1024],
              ['xl', 1280],
              ['2xl', 1536],
            ].map(([name, value]) => (
              <tr key={String(name)}>
                <td className="mono">{name}</td>
                <td className="mono">{value}px</td>
                <td>{cssWidth >= Number(value) ? '✓ 已超过' : '未达到'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
