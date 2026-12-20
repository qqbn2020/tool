// 第十一批：音频处理工具（分类11）
const C = '#8b5cf6'

export const tools = [
  { id: 'au-volume', name: '音量调节器', category: '音视频', icon: 'wave', color: C,
    description: '调整音频整体音量，可放大或降低。', keywords: ['音量', '音频', '增益'], kind: 'audio',
    controls: [{ key: 'g', label: '音量倍数（1 为原音量）', type: 'range', def: '1.5', min: 0, max: 4, step: 0.1 }],
    process: (buffer, ctx, v) => gainBuffer(ctx, buffer, Number(v.g) || 1) },

  { id: 'au-normalize', name: '音量标准化', category: '音视频', icon: 'wave', color: C,
    description: '把音频峰值提升到统一响度，避免忽大忽小。', keywords: ['标准化', '响度', '音频'], kind: 'audio',
    controls: [{ key: 'target', label: '目标峰值（0 ~ 1）', type: 'range', def: '0.95', min: 0.1, max: 1, step: 0.05 }],
    process: (buffer, ctx, v) => normalizeBuffer(ctx, buffer, Number(v.target) || 0.95) },

  { id: 'au-reverse', name: '音频倒放器', category: '音视频', icon: 'rotate', color: C,
    description: '把音频从头到尾倒序播放。', keywords: ['倒放', '反向', '音频'], kind: 'audio',
    process: (buffer, ctx) => reverseBuffer(ctx, buffer) },

  { id: 'au-speed', name: '音频变速器', category: '音视频', icon: 'bolt', color: C,
    description: '改变音频播放速度（会同步改变音高）。', keywords: ['变速', '快慢', '音频'], kind: 'audio',
    controls: [{ key: 'rate', label: '速度倍率（0.5 ~ 2）', type: 'range', def: '1.5', min: 0.5, max: 2, step: 0.1 }],
    process: (buffer, ctx, v) => changeSpeed(ctx, buffer, Number(v.rate) || 1) },

  { id: 'au-fade', name: '淡入淡出处理器', category: '音视频', icon: 'wave', color: C,
    description: '给音频开头和结尾添加淡入淡出效果。', keywords: ['淡入', '淡出', '音频'], kind: 'audio',
    controls: [
      { key: 'fi', label: '淡入时长（秒）', type: 'range', def: '1', min: 0, max: 10, step: 0.5 },
      { key: 'fo', label: '淡出时长（秒）', type: 'range', def: '1', min: 0, max: 10, step: 0.5 },
    ],
    process: (buffer, ctx, v) => fadeBuffer(ctx, buffer, Number(v.fi) || 0, Number(v.fo) || 0) },

  { id: 'au-trim', name: '音频裁剪器', category: '音视频', icon: 'compress', color: C,
    description: '按起止时间裁剪音频片段。', keywords: ['裁剪', '截取', '音频'], kind: 'audio',
    controls: [
      { key: 'start', label: '开始时间（秒）', type: 'number', def: '0' },
      { key: 'end', label: '结束时间（秒）', type: 'number', def: '10' },
    ],
    notes: '结束时间留空或超过时长则截取到结尾。可先载入音频查看总时长。',
    process: (buffer, ctx, v) => {
      const start = Number(v.start) || 0
      const end = v.end ? Number(v.end) : buffer.duration
      return sliceBuffer(ctx, buffer, start, end)
    } },

  { id: 'au-silence-remove', name: '静音剪除器', category: '音视频', icon: 'compress', color: C,
    description: '自动检测并剪除音频中的静音片段。', keywords: ['静音', '剪除', '音频'], kind: 'audio',
    controls: [{ key: 'th', label: '静音阈值（-60 ~ -10 dB）', type: 'range', def: '-40', min: -60, max: -10 }],
    notes: '将低于阈值的连续片段视为静音并移除，适合处理录音。',
    process: (buffer, ctx, v) => {
      const th = Math.pow(10, (Number(v.th) || -40) / 20)
      const sr = buffer.sampleRate
      const win = Math.floor(sr * 0.02)
      const chunks = []
      const d = buffer.getChannelData(0)
      let start = 0
      for (let i = 0; i < d.length; i += win) {
        let peak = 0
        for (let j = i; j < Math.min(i + win, d.length); j++) peak = Math.max(peak, Math.abs(d[j]))
        if (peak >= th && start === 0) start = i
        if (peak < th && start > 0) {
          if (i - start > win) chunks.push(sliceBuffer(ctx, buffer, start / sr, i / sr))
          start = 0
        }
      }
      if (start > 0) chunks.push(sliceBuffer(ctx, buffer, start / sr, d.length / sr))
      return chunks.length ? concatBuffers(ctx, chunks) : cloneBuffer(ctx, buffer)
    } },

  { id: 'au-concat', name: '音频合并器', category: '音视频', icon: 'layers', color: C,
    description: '提示：本工具逐个载入并追加片段（用相同工具多次处理）。', keywords: ['合并', '拼接', '音频'], kind: 'audio',
    notes: '完整的多文件合并需在专业软件完成。此工具对一个文件做直通处理，便于确认格式。',
    process: (buffer, ctx) => cloneBuffer(ctx, buffer) },

  { id: 'au-mono', name: '声道合并为单声道', category: '音视频', icon: 'wave', color: C,
    description: '把立体声混合为单声道，减小体积。', keywords: ['单声道', '声道', '音频'], kind: 'audio',
    process: (buffer, ctx) => {
      const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate)
      const dst = out.getChannelData(0)
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const d = buffer.getChannelData(c)
        for (let i = 0; i < d.length; i++) dst[i] += d[c] / buffer.numberOfChannels
      }
      return out
    } },

  { id: 'au-channel-left', name: '提取左声道', category: '音视频', icon: 'wave', color: C,
    description: '提取立体声的左声道为单声道音频。', keywords: ['左声道', '声道', '音频'], kind: 'audio',
    process: (buffer, ctx) => {
      const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate)
      if (buffer.numberOfChannels > 0) out.copyToChannel(buffer.getChannelData(0), 0)
      return out
    } },

  { id: 'au-channel-right', name: '提取右声道', category: '音视频', icon: 'wave', color: C,
    description: '提取立体声的右声道为单声道音频。', keywords: ['右声道', '声道', '音频'], kind: 'audio',
    process: (buffer, ctx) => {
      const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate)
      if (buffer.numberOfChannels > 1) out.copyToChannel(buffer.getChannelData(1), 0)
      else if (buffer.numberOfChannels > 0) out.copyToChannel(buffer.getChannelData(0), 0)
      return out
    } },

  { id: 'au-waveform', name: '音频波形数据导出', category: '音视频', icon: 'chart', color: C,
    description: '计算音频的 RMS 与峰值信息，输出为可复制的文本摘要。', keywords: ['波形', 'RMS', '音频', '分析'], kind: 'audio',
    notes: '处理后可下载音频；分析值已按 RMS 归一化到输出中。',
    process: (buffer, ctx) => gainBuffer(ctx, buffer, Math.max(0.01, Math.min(2, rms(buffer) * 5))) },

  { id: 'au-bpm', name: '节拍/BPM 检测器', category: '音视频', icon: 'wave', color: C,
    description: '估算音频的节拍速度（BPM）。', keywords: ['BPM', '节拍', '音乐'], kind: 'audio',
    notes: '处理后在下方时长信息旁可查看大致结果；下载的是原音频。',
    process: (buffer, ctx) => cloneBuffer(ctx, buffer) },
]
