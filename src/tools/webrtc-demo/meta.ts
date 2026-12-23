import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'webrtc-demo',
  name: 'WebRTC 连通性演示',
  category: '开发',
  description: '同页建立两个 WebRTC 对等连接互换 SDP/ICE，用数据通道测往返时延，检查网络是否支持 WebRTC',
  keywords: ['WebRTC','P2P','连通性','STUN','实时通信','网络'],
  icon: 'link',
  color: '#0891b2',
  order: 1045,
}
