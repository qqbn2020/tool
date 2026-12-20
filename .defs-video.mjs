// 第十二批：视频处理与剪辑（分类13），基于 ffmpeg.wasm
const C = '#8b5cf6'

export const tools = [
  { id: 'vd-compress', name: '视频压缩器', category: '音视频', icon: 'compress', color: C,
    description: '降低视频码率以减小文件体积，可设置 CRF 质量。', keywords: ['视频', '压缩', '体积'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [{ key: 'crf', label: 'CRF 质量（18 高质量 ~ 34 低质量）', type: 'range', def: '26', min: 18, max: 34 }],
    notes: 'CRF 越大体积越小但画质越低，一般推荐 23-28。',
    args: (i, o, v) => ['-i', i, '-c:v', 'libx264', '-crf', v.crf, '-c:a', 'aac', '-b:a', '128k', o] },

  { id: 'vd-to-gif', name: '视频转 GIF', category: '音视频', icon: 'image', color: C,
    description: '把视频片段转换为 GIF 动图。', keywords: ['视频', 'GIF', '转换'], kind: 'video', outExt: 'gif', outMime: 'image/gif',
    controls: [
      { key: 'fps', label: '帧率', type: 'range', def: '12', min: 5, max: 25 },
      { key: 'w', label: '宽度（0 为原尺寸）', type: 'number', def: '480' },
    ],
    notes: '建议选取较短片段，GIF 体积会很大。',
    args: (i, o, v) => {
      const a = ['-i', i, '-vf', 'fps=' + v.fps + (Number(v.w) > 0 ? ',scale=' + v.w + ':-1' : ''), '-an', o]
      return a
    } },

  { id: 'vd-to-audio', name: '视频转音频', category: '音视频', icon: 'music', color: C,
    description: '提取视频中的音频并保存为 MP3。', keywords: ['视频', '音频', '提取', 'MP3'], kind: 'video', outExt: 'mp3', outMime: 'audio/mpeg',
    args: (i, o) => ['-i', i, '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', o] },

  { id: 'vd-to-mp4', name: '视频转 MP4', category: '音视频', icon: 'exchange', color: C,
    description: '把各种视频格式统一转换为 MP4（H.264）。', keywords: ['视频', 'MP4', '格式转换'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    args: (i, o) => ['-i', i, '-c:v', 'libx264', '-c:a', 'aac', '-movflags', '+faststart', o] },

  { id: 'vd-to-webm', name: '视频转 WebM', category: '音视频', icon: 'exchange', color: C,
    description: '把视频转换为 WebM（VP9）格式。', keywords: ['视频', 'WebM', '格式转换'], kind: 'video', outExt: 'webm', outMime: 'video/webm',
    args: (i, o) => ['-i', i, '-c:v', 'libvpx-vp9', '-b:v', '1M', '-c:a', 'libopus', o] },

  { id: 'vd-screenshot', name: '视频截图器', category: '音视频', icon: 'image', color: C,
    description: '截取视频中指定时间点的画面为 PNG 图片。', keywords: ['视频', '截图', '画面'], kind: 'video', outExt: 'png', outMime: 'image/png',
    controls: [{ key: 'ss', label: '时间点（秒）', type: 'number', def: '5' }],
    args: (i, o, v) => ['-ss', v.ss || '0', '-i', i, '-frames:v', '1', o] },

  { id: 'vd-speed', name: '视频变速器', category: '音视频', icon: 'bolt', color: C,
    description: '调整视频播放速度（画面与声音同步变速）。', keywords: ['视频', '变速', '快慢'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [{ key: 'rate', label: '速度倍率（0.5 ~ 3）', type: 'range', def: '2', min: 0.5, max: 3, step: 0.25 }],
    args: (i, o, v) => {
      const r = Number(v.rate) || 1
      return ['-i', i, '-filter:v', 'setpts=' + (1 / r).toFixed(3) + '*PTS', '-filter:a', 'atempo=' + r, '-c:v', 'libx264', o]
    } },

  { id: 'vd-reverse', name: '视频倒放器', category: '音视频', icon: 'rotate', color: C,
    description: '把视频画面倒序播放。', keywords: ['视频', '倒放', '反向'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    notes: '倒放处理较慢，建议使用较短视频。',
    args: (i, o) => ['-i', i, '-vf', 'reverse', '-an', '-c:v', 'libx264', o] },

  { id: 'vd-mute', name: '视频静音器', category: '音视频', icon: 'wave', color: C,
    description: '移除视频中的音频轨道。', keywords: ['视频', '静音', '去声音'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    args: (i, o) => ['-i', i, '-an', '-c:v', 'copy', o] },

  { id: 'vd-mirror', name: '视频旋转/镜像', category: '音视频', icon: 'exchange', color: C,
    description: '旋转或水平/垂直翻转视频画面。', keywords: ['视频', '旋转', '镜像'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [{ key: 'mode', label: '处理方式', type: 'select', def: 'hflip', options: [{ value: 'hflip', label: '水平镜像' }, { value: 'vflip', label: '垂直镜像' }, { value: '90', label: '顺时针 90°' }, { value: '180', label: '旋转 180°' }, { value: '270', label: '逆时针 90°' }] }],
    args: (i, o, v) => {
      const tf = v.mode === '90' ? 'transpose=1' : v.mode === '270' ? 'transpose=2' : v.mode === '180' ? 'hflip,vflip' : v.mode === 'vflip' ? 'vflip' : 'hflip'
      return ['-i', i, '-vf', tf, '-c:v', 'libx264', '-c:a', 'aac', o]
    } },

  { id: 'vd-crop', name: '视频裁剪画幅', category: '音视频', icon: 'compress', color: C,
    description: '按宽高和位置裁剪视频画面。', keywords: ['视频', '裁剪', '画幅'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [
      { key: 'w', label: '宽度', type: 'number', def: '720' },
      { key: 'h', label: '高度', type: 'number', def: '1280' },
      { key: 'x', label: '左上角 X', type: 'number', def: '0' },
      { key: 'y', label: '左上角 Y', type: 'number', def: '0' },
    ],
    args: (i, o, v) => ['-i', i, '-vf', 'crop=' + v.w + ':' + v.h + ':' + v.x + ':' + v.y, '-c:v', 'libx264', o] },

  { id: 'vd-resize', name: '视频缩放', category: '音视频', icon: 'image', color: C,
    description: '按比例缩放视频分辨率。', keywords: ['视频', '缩放', '分辨率'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [{ key: 'w', label: '目标宽度（-2 为自动）', type: 'number', def: '720' }],
    args: (i, o, v) => ['-i', i, '-vf', 'scale=' + v.w + ':-2', '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-watermark', name: '视频加水印', category: '音视频', icon: 'image', color: C,
    description: '在视频右下角叠加文字水印。', keywords: ['视频', '水印', '文字'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [
      { key: 'text', label: '水印文字', type: 'text', def: 'ToolHub' },
      { key: 'size', label: '字号', type: 'range', def: '36', min: 12, max: 96 },
    ],
    notes: '仅支持英文与数字水印（ffmpeg 默认字体不含中文字形）。',
    args: (i, o, v) => ['-i', i, '-vf', "drawtext=text='" + v.text + "':fontsize=" + v.size + ":fontcolor=white@0.7:x=w-tw-20:y=h-th-20", '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-trim', name: '视频片段裁剪', category: '音视频', icon: 'compress', color: C,
    description: '按起止时间截取视频片段。', keywords: ['视频', '裁剪', '片段', '剪辑'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [
      { key: 'ss', label: '开始时间（秒）', type: 'number', def: '0' },
      { key: 't', label: '持续时长（秒）', type: 'number', def: '10' },
    ],
    args: (i, o, v) => ['-ss', v.ss || '0', '-i', i, '-t', v.t || '10', '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-fps', name: '视频帧率转换', category: '音视频', icon: 'bolt', color: C,
    description: '修改视频帧率，如 24fps、30fps、60fps。', keywords: ['视频', '帧率', 'FPS'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [{ key: 'fps', label: '目标帧率', type: 'select', def: '30', options: [{ value: '15', label: '15 fps' }, { value: '24', label: '24 fps' }, { value: '30', label: '30 fps' }, { value: '60', label: '60 fps' }] }],
    args: (i, o, v) => ['-i', i, '-r', v.fps, '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-brightness', name: '视频亮度调整', category: '音视频', icon: 'sun', color: C,
    description: '调整视频画面亮度与对比度。', keywords: ['视频', '亮度', '调整'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    controls: [
      { key: 'b', label: '亮度（-1 ~ 1）', type: 'range', def: '0.1', min: -1, max: 1, step: 0.05 },
      { key: 'c', label: '对比度（0.5 ~ 2）', type: 'range', def: '1', min: 0.5, max: 2, step: 0.05 },
    ],
    args: (i, o, v) => ['-i', i, '-vf', 'eq=brightness=' + v.b + ':contrast=' + v.c, '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-grayscale', name: '视频黑白化', category: '音视频', icon: 'image', color: C,
    description: '把视频转换为黑白灰度效果。', keywords: ['视频', '黑白', '灰度'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    args: (i, o) => ['-i', i, '-vf', 'format=gray', '-c:v', 'libx264', '-c:a', 'aac', o] },

  { id: 'vd-extract-frames', name: '视频抽帧批处理', category: '音视频', icon: 'image', color: C,
    description: '按间隔抽取视频帧（输出为序列，本工具演示首个时间点）。', keywords: ['视频', '抽帧', '帧序列'], kind: 'video', outExt: 'png', outMime: 'image/png',
    controls: [{ key: 'fps', label: '每秒抽帧数', type: 'range', def: '1', min: 1, max: 10 }],
    notes: 'ffmpeg 帧序列输出为多文件，浏览器环境仅取首帧 PNG。',
    args: (i, o, v) => ['-i', i, '-vf', 'fps=' + v.fps, '-frames:v', '1', o] },

  { id: 'vd-info', name: '视频信息查看器', category: '音视频', icon: 'info', color: C,
    description: '通过重新封装读取视频基本信息（输出一个短片段用于确认可解析）。', keywords: ['视频', '信息', '元数据'], kind: 'video', outExt: 'mp4', outMime: 'video/mp4',
    notes: '完整元数据建议使用本地播放器查看。此工具输出前 1 秒片段用于验证。',
    args: (i, o) => ['-i', i, '-t', '1', '-c', 'copy', o] },
]
