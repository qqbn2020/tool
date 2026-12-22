/** ffmpeg.wasm 统一入口：引擎文件全部托管在本站 public/ffmpeg/ 下（lib 为 API，core 为 WASM），不依赖外网 CDN。
 *  单例加载，多个工具共用同一份已初始化的实例，避免重复下载 30MB。 */

export type FFmpegInstance = {
  load: (cfg: { coreURL: string; wasmURL: string; workerURL: string }) => Promise<void>
  exec: (args: string[]) => Promise<number>
  readFile: (name: string) => Promise<Uint8Array>
  writeFile: (name: string, data: Uint8Array) => Promise<void>
  deleteFile: (name: string) => Promise<void>
}

let instance: FFmpegInstance | null = null
let pending: Promise<FFmpegInstance> | null = null
const logLines: string[] = []

export const ffmpegBase = () => new URL(`${import.meta.env.BASE_URL}ffmpeg/`, document.baseURI).href

/** 引擎日志尾部，用于把 ffmpeg 的真实报错回显给用户 */
export const ffmpegLogs = () => logLines.slice(-200)

export function loadFFmpeg(onStatus?: (msg: string) => void): Promise<FFmpegInstance> {
  if (instance) return Promise.resolve(instance)
  if (pending) return pending
  pending = (async () => {
    onStatus?.('正在加载媒体引擎（首次约需下载 30MB，请稍候）…')
    const base = ffmpegBase()
    const mod: any = await import(/* @vite-ignore */ `${base}lib/index.js`)
    const ff = new mod.FFmpeg() as FFmpegInstance & { on?: (ev: string, cb: (e: { message: string }) => void) => void }
    ff.on?.('log', ({ message }) => {
      logLines.push(message)
      if (logLines.length > 400) logLines.splice(0, logLines.length - 400)
    })
    await ff.load({
      coreURL: `${base}core/ffmpeg-core.js`,
      wasmURL: `${base}core/ffmpeg-core.wasm`,
      workerURL: `${base}lib/worker.js`,
    })
    instance = ff as FFmpegInstance
    return instance
  })()
  pending.catch(() => { pending = null })
  return pending
}

/** 把执行结果写成本地下载，文件名自动带扩展名 */
export function saveOutput(bytes: Uint8Array, name: string, mime: string) {
  const blob = new Blob([bytes as unknown as BlobPart], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 读取 ffmpeg 日志末尾若干行，用于把失败原因展示给用户 */
export function tailLog(lines: string[], n = 3) {
  const useful = lines.filter((l) => !/^(ffmpeg version|built with|configuration:|lib(av|sw))/i.test(l))
  return useful.slice(-n).join(' / ')
}
