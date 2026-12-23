import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { DEFAULT_DOWN_URL, DEFAULT_UP_URL, runSpeedtest, type SpeedProgress, type SpeedResult, type Stage } from './speedtest'

const STAGE_LABEL: Record<Stage, string> = {
  idle: '待开始',
  latency: '测延迟',
  down: '测下行',
  up: '测上行',
  done: '已完成',
}

const mbpsToMBs = (mbps: number): string => (mbps / 8).toFixed(1)

export default function NetSpeedtestTool() {
  const [claimedMbps, setClaimedMbps] = useState('500')
  const [downStreams, setDownStreams] = useState('6')
  const [upStreams, setUpStreams] = useState('3')
  const [durationSeconds, setDurationSeconds] = useState('10')
  const [downUrl, setDownUrl] = useState(DEFAULT_DOWN_URL)
  const [upUrl, setUpUrl] = useState(DEFAULT_UP_URL)
  const [progress, setProgress] = useState<SpeedProgress | null>(null)
  const [result, setResult] = useState<SpeedResult | null>(null)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const toast = useToast()

  useEffect(() => () => controllerRef.current?.abort(), [])

  const start = async () => {
    if (running) return
    const controller = new AbortController()
    controllerRef.current = controller
    setRunning(true)
    setResult(null)
    setError('')
    setProgress({ stage: 'latency', bytes: 0, elapsedMs: 0, mbps: 0, samples: [] })
    try {
      const data = await runSpeedtest(
        {
          downStreams: Number(downStreams),
          upStreams: Number(upStreams),
          durationMs: Number(durationSeconds) * 1000,
          downChunkBytes: 25_000_000,
          upChunkBytes: 2_000_000,
          downUrl,
          upUrl,
        },
        { signal: controller.signal, onProgress: (snapshot) => setProgress(snapshot) },
      )
      setResult(data)
      setProgress({ stage: 'done', bytes: data.downBytes, elapsedMs: data.durationMs, mbps: data.downMbps, samples: data.downSamples })
      toast('测速完成', 'success')
    } catch (err) {
      if (err instanceof Error && err.name === 'CancelledError') {
        toast('已停止', 'success')
      } else {
        setError(err instanceof Error ? err.message : '测速失败')
        toast('测速失败', 'error')
      }
    } finally {
      controllerRef.current = null
      setRunning(false)
    }
  }

  const stop = () => {
    controllerRef.current?.abort()
  }

  const stage = progress?.stage ?? 'idle'
  const liveMbps = progress?.mbps ?? 0
  const samples = progress?.samples ?? []
  const maxSample = Math.max(...samples.map((sample) => sample.mbps), 1)
  const claimed = Number(claimedMbps)
  const achieved = result && claimed > 0 ? Math.round((result.downMbps / claimed) * 100) : null

  return (
    <ToolLayout title="宽带速度测试" description="多流并发拉满链路，测下行/上行带宽与延迟抖动，浏览器里直接跑">
      <Panel title="测试设置">
        <div className="grid2">
          <Field label="宽带标称下行（Mbps）" hint="如 100 / 500 / 1000">
            <Input value={claimedMbps} onChange={setClaimedMbps} ariaLabel="标称带宽" />
          </Field>
          <Field label="单阶段时长（秒）">
            <Input value={durationSeconds} onChange={setDurationSeconds} ariaLabel="测试时长" />
          </Field>
          <Field label="下行并发流数" hint="建议 4–8，太少测不出上限">
            <Input value={downStreams} onChange={setDownStreams} ariaLabel="下行并发" />
          </Field>
          <Field label="上行并发流数">
            <Input value={upStreams} onChange={setUpStreams} ariaLabel="上行并发" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <Button variant={running ? 'danger' : 'primary'} onClick={running ? stop : () => void start()}>
            {running ? '停止测试' : '开始测速'}
          </Button>
          <span className="chip">{STAGE_LABEL[stage]}</span>
          {progress && stage !== 'idle' && <span className="chip chip-warn">已传输 {(progress.bytes / 1e6).toFixed(0)} MB</span>}
        </div>
      </Panel>

      <Panel title="实时速度">
        <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
          <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1, color: running ? '#2563eb' : undefined }}>
            {liveMbps.toFixed(1)}
            <span style={{ fontSize: 16, fontWeight: 500, marginLeft: 6 }}>Mbps</span>
          </div>
          <div className="faint" style={{ fontSize: 13 }}>
            ≈ {mbpsToMBs(liveMbps)} MB/s · {STAGE_LABEL[stage]}
          </div>
        </div>
        <div className="row" style={{ alignItems: 'flex-end', gap: 2, height: 90, marginTop: 8 }}>
          {samples.map((sample, index) => (
            <div
              key={sample.ms + '-' + index}
              title={sample.ms + 'ms：' + sample.mbps + ' Mbps'}
              style={{
                flex: 1,
                height: Math.max(2, (sample.mbps / maxSample) * 88),
                background: stage === 'up' ? '#7c3aed' : '#2563eb',
                borderRadius: '2px 2px 0 0',
                opacity: 0.85,
              }}
            />
          ))}
        </div>
        {samples.length === 0 && (
          <div className="faint" style={{ fontSize: 12, textAlign: 'center' }}>
            点击开始后这里会出现实时采样柱状图（每 250ms 一个点）
          </div>
        )}
      </Panel>

      {result && (
        <Panel title="测试结果">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip chip-ok">下行 {result.downMbps} Mbps</span>
            <span className="chip chip-ok">上行 {result.upMbps} Mbps</span>
            <span className="chip">延迟 {result.latency.min} ms（平均 {result.latency.avg}）</span>
            <span className="chip">抖动 {result.latency.jitter} ms</span>
            {achieved !== null && <span className="chip chip-warn">达成率 {achieved}%</span>}
            {result.cancelled && <span className="chip chip-warn">被中断，数据仅供参考</span>}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <tbody>
              <tr style={{ borderTop: '1px solid var(--line)' }}>
                <td className="faint" style={{ padding: '6px 8px' }}>下行</td>
                <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                  {result.downMbps} Mbps · {mbpsToMBs(result.downMbps)} MB/s
                </td>
                <td className="faint" style={{ padding: '6px 8px' }}>共接收 {(result.downBytes / 1e6).toFixed(0)} MB</td>
              </tr>
              <tr style={{ borderTop: '1px solid var(--line)' }}>
                <td className="faint" style={{ padding: '6px 8px' }}>上行</td>
                <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                  {result.upMbps} Mbps · {mbpsToMBs(result.upMbps)} MB/s
                </td>
                <td className="faint" style={{ padding: '6px 8px' }}>共发送 {(result.upBytes / 1e6).toFixed(0)} MB</td>
              </tr>
              <tr style={{ borderTop: '1px solid var(--line)' }}>
                <td className="faint" style={{ padding: '6px 8px' }}>延迟样本</td>
                <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.latency.samples.join(' / ')} ms</td>
                <td className="faint" style={{ padding: '6px 8px' }}>未加载状态下的往返</td>
              </tr>
              <tr style={{ borderTop: '1px solid var(--line)' }}>
                <td className="faint" style={{ padding: '6px 8px' }}>换算参考</td>
                <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                  下载 2GB 文件约 {result.downMbps > 0 ? Math.round((2048 * 8) / result.downMbps) : '—'} 秒
                </td>
                <td className="faint" style={{ padding: '6px 8px' }}>理论耗时，不含服务端限速</td>
              </tr>
            </tbody>
          </table>
          {result.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {error && (
        <Panel title="测试失败">
          <div style={{ color: 'var(--danger)', fontSize: 13, lineHeight: 1.8 }}>{error}</div>
        </Panel>
      )}

      <Panel title="数据源（高级）">
        <Field label="下行地址模板（{bytes} 会被替换成块大小）">
          <Input value={downUrl} onChange={setDownUrl} ariaLabel="下行地址" />
        </Field>
        <div style={{ marginTop: 10 }}>
          <Field label="上行地址（需接受跨域 POST）">
            <Input value={upUrl} onChange={setUpUrl} ariaLabel="上行地址" />
          </Field>
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          默认用 Cloudflare 测速端点（实测返回 access-control-allow-origin: *）。换成自家 CDN 的大文件地址更接近真实业务链路。
        </div>
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>必须多流并发：单条 TCP 受 BDP 限制，千兆链路用单流常常只跑出 200–400Mbps，那只是单线程速度。</li>
          <li>下行按实际读到的字节数 ÷ 时长计算，采样窗口 250ms；上行按服务端已接收完成的分块数计算，所以在途数据不计，结果略偏保守。</li>
          <li>测的是浏览器到测速端点这段链路，不等于运营商承诺带宽；WiFi、代理/VPN、浏览器并发上限、端点距离都会压低结果。</li>
          <li>测不到丢包率、UDP 质量；HTTPS 页面只能请求 HTTPS 端点，且端点必须允许跨域。</li>
          <li>测速会跑满带宽，建议关掉下载/视频/备份再测；移动网络注意流量消耗。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
