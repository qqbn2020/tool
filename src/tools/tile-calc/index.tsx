import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

const SIZES: { value: string; label: string; w: number; h: number }[] = [
  { value: '300x300', label: '300×300 mm（厨卫小砖）', w: 300, h: 300 },
  { value: '400x400', label: '400×400 mm', w: 400, h: 400 },
  { value: '600x600', label: '600×600 mm（客厅常用）', w: 600, h: 600 },
  { value: '800x800', label: '800×800 mm（大板）', w: 800, h: 800 },
  { value: '750x1500', label: '750×1500 mm（长条大板）', w: 750, h: 1500 },
  { value: '200x1000', label: '200×1000 mm（木纹砖）', w: 200, h: 1000 },
]

interface TileOut {
  error: string
  totalArea: number
  areaPerRoom: number
  tileArea: number
  plainPerRoom: number
  gridPerRoom: number
  rowsNeed: number
  colsNeed: number
  needed: number
  boxes: number
  boxSize: number
  pieces: number
  cost: number
  tileLabel: string
}

const EMPTY_TILE: TileOut = {
  error: '',
  totalArea: 0,
  areaPerRoom: 0,
  tileArea: 1,
  plainPerRoom: 0,
  gridPerRoom: 0,
  rowsNeed: 0,
  colsNeed: 0,
  needed: 0,
  boxes: 0,
  boxSize: 1,
  pieces: 0,
  cost: 0,
  tileLabel: '',
}

export default function TileCalcTool() {
  const [roomLength, setRoomLength] = useState('5')
  const [roomWidth, setRoomWidth] = useState('4')
  const [count, setCount] = useState('1')
  const [size, setSize] = useState('800x800')
  const [waste, setWaste] = useState('8')
  const [perBox, setPerBox] = useState('3')
  const [price, setPrice] = useState('0')

  const result = useMemo<TileOut>(() => {
    const rooms = Math.max(1, Number(count) || 1)
    const length = Number(roomLength)
    const width = Number(roomWidth)
    if (!(length > 0) || !(width > 0)) return { ...EMPTY_TILE, error: '房间长宽要大于 0' }
    const tile = SIZES.find((item) => item.value === size) ?? SIZES[3]
    const areaPerRoom = length * width
    const totalArea = areaPerRoom * rooms
    const tileArea = (tile.w / 1000) * (tile.h / 1000)
    const rowsNeed = Math.ceil(length / (tile.w / 1000))
    const colsNeed = Math.ceil(width / (tile.h / 1000))
    const plainPerRoom = Math.ceil(totalArea / tileArea)
    const gridPerRoom = rowsNeed * colsNeed
    const wasteRate = Math.max(0, Math.min(30, Number(waste) || 0)) / 100
    const needed = Math.ceil((totalArea / tileArea) * (1 + wasteRate))
    const boxSize = Math.max(1, Number(perBox) || 1)
    const boxes = Math.ceil(needed / boxSize)
    const unitPrice = Math.max(0, Number(price) || 0)
    return {
      error: '',
      totalArea,
      areaPerRoom,
      tileArea,
      plainPerRoom,
      gridPerRoom,
      rowsNeed,
      colsNeed,
      needed,
      boxes,
      boxSize,
      pieces: boxes * boxSize,
      cost: unitPrice > 0 ? boxes * boxSize * unitPrice : 0,
      tileLabel: tile.label,
    }
  }, [roomLength, roomWidth, count, size, waste, perBox, price])

  const detail = useMemo(() => {
    if (result.error) return ''
    return `房间面积／间：${result.areaPerRoom.toFixed(2)} m²
总面积（${Math.max(1, Number(count) || 1)} 间）：${result.totalArea.toFixed(2)} m²
单片面积：${result.tileArea.toFixed(4)} m²（${result.tileLabel}）
按面积直接算：${result.plainPerRoom} 片／间
按整砖排列算：${result.rowsNeed} × ${result.colsNeed} = ${result.gridPerRoom} 片／间（更接近实际裁切）
加 ${waste}% 损耗后共需：${result.needed} 片
按 ${result.boxSize} 片／箱：需 ${result.boxes} 箱 = ${result.pieces} 片${result.cost > 0 ? `\n按单价估算：¥${result.cost.toFixed(2)}` : ''}`
  }, [result, count, waste])

  return (
    <ToolLayout
      title="瓷砖用量计算"
      description="面积 ÷ 单片面积只是下限，真正买料要按整砖排列加损耗，这里两种算法都给你"
    >
      <Panel title="房间">
        <div className="grid2">
          <Field label="长 (m)">
            <Input value={roomLength} onChange={setRoomLength} type="number" min={0.1} step={0.1} />
          </Field>
          <Field label="宽 (m)">
            <Input value={roomWidth} onChange={setRoomWidth} type="number" min={0.1} step={0.1} />
          </Field>
        </div>
        <Field label="相同房间数量" hint="多间同尺寸可直接乘">
          <Input value={count} onChange={setCount} type="number" min={1} />
        </Field>
      </Panel>

      <Panel title="瓷砖与损耗">
        <Field label="规格">
          <Select value={size} onChange={setSize} options={SIZES.map((item) => ({ value: item.value, label: item.label }))} grow />
        </Field>
        <div className="grid2">
          <Field label="损耗率 (%)" hint="常规直铺 5–8%，斜铺或小空间 10–15%">
            <Input value={waste} onChange={setWaste} type="number" min={0} max={30} />
          </Field>
          <Field label="每箱片数">
            <Input value={perBox} onChange={setPerBox} type="number" min={1} />
          </Field>
        </div>
        <Field label="每片单价 (元)" hint="填 0 则不估算总价">
          <Input value={price} onChange={setPrice} type="number" min={0} />
        </Field>
      </Panel>

      {result.error ? (
        <Panel title="提示">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="chip-ok chip">需 {result.needed} 片</span>
              <span className="chip">{result.boxes} 箱（{result.pieces} 片）</span>
              <span className="chip">总面积 {result.totalArea.toFixed(2)} m²</span>
              {result.cost > 0 && <span className="chip">约 ¥{result.cost.toFixed(0)}</span>}
            </div>
            <div style={{ marginTop: 12 }}>
              <ResultBox value={detail} rows={9} />
            </div>
          </Panel>

          <Panel title="买料提醒">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>同一批次色号要一次买够：补货很可能不同窑口，铺在同一空间会有色差。</li>
              <li>损耗不算浪费：墙角、门口、管道处都要裁切，切下来的边角基本不能再用。</li>
              <li>大板（750×1500 以上）铺贴人工费与损耗都更高，且对地面平整度要求更严。</li>
              <li>踢脚线、过门石、阳角条是单独计价的项目，不在这份瓷砖数量里。</li>
              <li>留 1–2 片原箱备用，日后破损替换才找得到同色同批。</li>
            </ul>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
