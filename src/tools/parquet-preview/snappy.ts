/**
 * Snappy 原始块格式解压（Parquet SNAPPY 压缩用），零依赖实现。
 * 格式：varint 未压缩长度，随后一串 tag：
 *   00 = literal（长度编码在 tag 高 6 位）
 *   01/10/11 = copy，按 1/2/4 字节偏移复制
 */

export function snappyDecompress(input: Uint8Array): Uint8Array {
  let pos = 0
  let expected = 0
  let shift = 0
  for (let i = 0; i < 5; i++) {
    if (pos >= input.length) throw new Error('Snappy 数据不完整')
    const byte = input[pos++]
    expected |= (byte & 0x7f) << shift
    if ((byte & 0x80) === 0) break
    shift += 7
  }
  if (expected < 0) throw new Error('Snappy 长度非法')

  const out = new Uint8Array(expected)
  let written = 0

  while (pos < input.length) {
    const tag = input[pos++]
    const kind = tag & 0x03
    if (kind === 0) {
      let length = tag >> 2
      if (length >= 60) {
        const extra = length - 59
        length = 0
        for (let i = 0; i < extra; i++) {
          if (pos >= input.length) throw new Error('Snappy literal 长度被截断')
          length |= input[pos++] << (8 * i)
        }
      }
      length += 1
      if (written + length > expected) throw new Error('Snappy 解压越界（数据损坏）')
      if (pos + length > input.length) throw new Error('Snappy literal 数据被截断')
      out.set(input.subarray(pos, pos + length), written)
      pos += length
      written += length
    } else {
      let length: number
      let offset: number
      if (kind === 1) {
        if (pos >= input.length) throw new Error('Snappy copy 被截断')
        length = ((tag >> 2) & 0x07) + 4
        offset = ((tag >> 5) << 8) | input[pos++]
      } else if (kind === 2) {
        if (pos + 1 >= input.length) throw new Error('Snappy copy 被截断')
        length = (tag >> 2) + 1
        offset = input[pos] | (input[pos + 1] << 8)
        pos += 2
      } else {
        if (pos + 3 >= input.length) throw new Error('Snappy copy 被截断')
        length = (tag >> 2) + 1
        offset =
          input[pos] | (input[pos + 1] << 8) | (input[pos + 2] << 16) | (input[pos + 3] << 24)
        pos += 4
      }
      if (offset <= 0 || offset > written) throw new Error('Snappy copy 偏移非法（数据损坏）')
      if (written + length > expected) throw new Error('Snappy 解压越界（数据损坏）')
      for (let i = 0; i < length; i++) {
        out[written] = out[written - offset]
        written += 1
      }
    }
  }

  if (written !== expected) throw new Error(`Snappy 解压长度不符（期望 ${expected}，实际 ${written}）`)
  return out
}
