import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'

interface Rule {
  name: string
  pattern: RegExp
}

const BROWSERS: Rule[] = [
  { name: 'QQ 浏览器', pattern: /QQBrowser\/([\d.]+)/ },
  { name: '夸克', pattern: /Quark\/([\d.]+)/ },
  { name: 'UC 浏览器', pattern: /UCBrowser\/([\d.]+)/ },
  { name: '微信内置', pattern: /MicroMessenger\/([\d.]+)/ },
  { name: '钉钉内置', pattern: /DingTalk\/([\d.]+)/ },
  { name: 'Edge', pattern: /Edg(?:e|A|iOS)?\/([\d.]+)/ },
  { name: 'Opera', pattern: /(?:OPR|Opera)\/([\d.]+)/ },
  { name: 'Firefox', pattern: /Firefox\/([\d.]+)/ },
  { name: 'Chrome', pattern: /Chrome\/([\d.]+)/ },
  { name: 'Safari', pattern: /Version\/([\d.]+).*Safari/ },
]

const ENGINES: Rule[] = [
  { name: 'Blink', pattern: /Chrome\/|Edg\// },
  { name: 'WebKit', pattern: /AppleWebKit\/([\d.]+)/ },
  { name: 'Gecko', pattern: /Gecko\/\d+|Firefox\// },
  { name: 'Trident', pattern: /Trident\/|MSIE/ },
]

const OS: Rule[] = [
  { name: 'Windows 10 / 11', pattern: /Windows NT 10\.0/ },
  { name: 'Windows 8.1', pattern: /Windows NT 6\.3/ },
  { name: 'Windows 7', pattern: /Windows NT 6\.1/ },
  { name: 'Windows', pattern: /Windows/ },
  { name: 'Android', pattern: /Android ([\d.]+)/ },
  { name: 'iOS', pattern: /(?:iPhone|iPad).*OS ([\d_]+)/ },
  { name: 'macOS', pattern: /Mac OS X ([\d_.]+)/ },
  { name: 'HarmonyOS', pattern: /HarmonyOS|OpenHarmony/ },
  { name: 'Linux', pattern: /Linux/ },
  { name: 'ChromeOS', pattern: /CrOS/ },
]

const match = (rules: Rule[], ua: string): { name: string; version: string } => {
  for (const rule of rules) {
    const found = rule.pattern.exec(ua)
    if (found) return { name: rule.name, version: (found[1] ?? '').replace(/_/g, '.') }
  }
  return { name: '未知', version: '' }
}

export default function UaParseTool() {
  const [ua, setUa] = useState(() => (typeof navigator === 'undefined' ? '' : navigator.userAgent))

  const result = useMemo(() => {
    const browser = match(BROWSERS, ua)
    const engine = match(ENGINES, ua)
    const os = match(OS, ua)
    const mobile = /Mobile|Android|iPhone|iPad|HarmonyOS/i.test(ua)
    const tablet = /iPad|Tablet/i.test(ua)
    const bot = /bot|crawler|spider|curl|wget|python-requests/i.test(ua)
    const device = bot ? '爬虫 / 脚本' : tablet ? '平板' : mobile ? '手机' : '桌面'
    return { browser, engine, os, device }
  }, [ua])

  return (
    <ToolLayout title="UA 解析" description="粘贴 User-Agent 或直接看当前浏览器，识别内核、系统与设备">
      <Panel
        title="User-Agent"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setUa(navigator.userAgent)}>
              读取当前浏览器
            </Button>
            <Button variant="ghost" onClick={() => setUa('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={ua} onChange={setUa} rows={4} mono placeholder="粘贴 UA 字符串" />
      </Panel>

      <Panel title="解析结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 150 }}>浏览器</td>
              <td className="mono">{result.browser.version ? `${result.browser.name} ${result.browser.version}` : result.browser.name}</td>
            </tr>
            <tr>
              <td>渲染内核</td>
              <td className="mono">{result.engine.version ? `${result.engine.name} ${result.engine.version}` : result.engine.name}</td>
            </tr>
            <tr>
              <td>操作系统</td>
              <td className="mono">{result.os.version ? `${result.os.name} ${result.os.version}` : result.os.name}</td>
            </tr>
            <tr>
              <td>设备类型</td>
              <td className="mono">{result.device}</td>
            </tr>
            <tr>
              <td>字符长度</td>
              <td className="mono">{ua.length}</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          识别基于常见 UA 特征串，非标准协议；UA 可由客户端随意伪造，不能用于安全校验。
        </p>
      </Panel>
    </ToolLayout>
  )
}
