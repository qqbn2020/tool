import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

export default function WebrtcDemoTool() {
  const [logs, setLogs] = useState<string[]>([])
  const [state, setState] = useState('未连接')
  const [rtt, setRtt] = useState(0)
  const [pings, setPings] = useState(0)
  const [running, setRunning] = useState(false)

  const pc1Ref = useRef<RTCPeerConnection | null>(null)
  const pc2Ref = useRef<RTCPeerConnection | null>(null)
  const channelRef = useRef<RTCDataChannel | null>(null)
  const pingRef = useRef<number>(0)
  const timerRef = useRef<number | null>(null)

  const log = (message: string) => {
    setLogs((prev) => [new Date().toLocaleTimeString('zh-CN') + '  ' + message, ...prev].slice(0, 40))
  }

  const cleanup = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (channelRef.current) channelRef.current.close()
    if (pc1Ref.current) pc1Ref.current.close()
    if (pc2Ref.current) pc2Ref.current.close()
    channelRef.current = null
    pc1Ref.current = null
    pc2Ref.current = null
    setRunning(false)
  }

  useEffect(() => () => cleanup(), [])

  const start = async () => {
    cleanup()
    setLogs([])
    setRtt(0)
    setPings(0)
    setState('协商中')
    const pc1 = new RTCPeerConnection()
    const pc2 = new RTCPeerConnection()
    pc1Ref.current = pc1
    pc2Ref.current = pc2

    pc1.onicecandidate = (event) => {
      if (event.candidate) {
        log('本端候选：' + event.candidate.type + ' / ' + event.candidate.protocol)
        void pc2.addIceCandidate(event.candidate)
      }
    }
    pc2.onicecandidate = (event) => {
      if (event.candidate) void pc1.addIceCandidate(event.candidate)
    }
    pc1.onconnectionstatechange = () => {
      log('pc1 连接状态：' + pc1.connectionState)
      setState(pc1.connectionState)
    }

    pc2.ondatachannel = (event) => {
      const channel = event.channel
      channel.onmessage = (message) => {
        const value = Number(message.data)
        if (!Number.isNaN(value) && value > 0) {
          setRtt(Math.round(performance.now() - value))
          channel.send(String(value))
        }
      }
    }

    const channel = pc1.createDataChannel('ping')
    channelRef.current = channel
    channel.onopen = () => {
      log('数据通道已打开，开始测往返时延')
      setRunning(true)
      timerRef.current = window.setInterval(() => {
        pingRef.current = performance.now()
        if (channel.readyState === 'open') {
          channel.send(String(pingRef.current))
          setPings((value) => value + 1)
        }
      }, 800)
    }
    channel.onmessage = (message) => {
      const value = Number(message.data)
      if (!Number.isNaN(value) && value !== pingRef.current) {
        setRtt(Math.round(performance.now() - value))
      }
    }

    const offer = await pc1.createOffer()
    await pc1.setLocalDescription(offer)
    log('已生成本地 Offer')
    await pc2.setRemoteDescription(offer)
    const answer = await pc2.createAnswer()
    await pc2.setLocalDescription(answer)
    await pc1.setRemoteDescription(answer)
    log('已互换 Offer / Answer')

    const stats = await pc1.getStats()
    stats.forEach((report) => {
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        log('选中的候选对已连通')
      }
    })
  }

  return (
    <ToolLayout description="WebRTC 连通性演示：同一页面建立两个对等连接并交换 SDP/ICE，用数据通道测往返时延，无需服务器">
      <Panel title="连接">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button onClick={() => void start()}>建立本地 P2P 连接</Button>
          <Button variant="ghost" onClick={() => { cleanup(); setState('未连接') }}>断开</Button>
          <span className="chip">状态 {state}</span>
          <span className="chip">往返时延 {rtt} ms</span>
          <span className="chip">心跳 {pings} 次</span>
          {running && <span className="chip">通道已打开</span>}
        </div>
        <p className="faint" style={{ marginTop: 12, marginBottom: 0, lineHeight: 1.8, fontSize: 12.5 }}>
          这里在同页面创建两个 RTCPeerConnection 直接互换 SDP 与 ICE 候选，相当于把信令服务器搬到了内存里。
          如果能连通，说明当前网络与浏览器允许 WebRTC；若始终停在 checking，通常是防火墙或代理拦截了 UDP。
        </p>
      </Panel>

      <Panel title="过程日志">
        {logs.length === 0 && <p className="faint" style={{ margin: 0 }}>点「建立本地 P2P 连接」开始。</p>}
        <div className="stack" style={{ gap: 3 }}>
          {logs.map((item, index) => (
            <span key={item + index} className="mono" style={{ fontSize: 12, color: index === 0 ? 'var(--text)' : 'var(--text-muted)' }}>{item}</span>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
