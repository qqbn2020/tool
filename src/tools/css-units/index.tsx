import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import styles from './css-units.module.css'

type Unit = 'px' | 'rem' | 'vw' | 'vh' | 'percent'

const COMMON_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64]

const format = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.round(value * 10000) / 10000
  return String(rounded)
}

export default function CssUnitsTool() {
  const [root, setRoot] = useState('16')
  const [viewportWidth, setViewportWidth] = useState('375')
  const [viewportHeight, setViewportHeight] = useState('667')
  const [parentWidth, setParentWidth] = useState('1200')
  const [designWidth, setDesignWidth] = useState('750')

  const [value, setValue] = useState('100')
  const [from, setFrom] = useState<Unit>('px')
  const [designValue, setDesignValue] = useState('75')

  const base = useMemo(() => {
    const rootPx = Number(root) || 16
    return {
      root: rootPx,
      vw: Number(viewportWidth) || 375,
      vh: Number(viewportHeight) || 667,
      parent: Number(parentWidth) || 1200,
      design: Number(designWidth) || 750,
    }
  }, [root, viewportWidth, viewportHeight, parentWidth, designWidth])

  const conversion = useMemo(() => {
    const input = Number(value)
    if (!Number.isFinite(input)) return null
    let px = input
    switch (from) {
      case 'rem':
        px = input * base.root
        break
      case 'vw':
        px = (input / 100) * base.vw
        break
      case 'vh':
        px = (input / 100) * base.vh
        break
      case 'percent':
        px = (input / 100) * base.parent
        break
      default:
        px = input
    }
    return {
      px,
      rem: px / base.root,
      vw: (px / base.vw) * 100,
      vh: (px / base.vh) * 100,
      percent: (px / base.parent) * 100,
    }
  }, [value, from, base])

  const design = useMemo(() => {
    const input = Number(designValue)
    if (!Number.isFinite(input)) return null
    return {
      vw: (input / base.design) * 100,
      percent: (input / base.design) * 100,
      pxAtViewport: (input / base.design) * base.vw,
    }
  }, [designValue, base])

  return (
    <ToolLayout
      title="CSS 单位换算"
      description="前端适配常用：px、rem、vw、vh、百分比按根字号与视口尺寸互转，附常用字号对照与设计稿换算"
    >
      <Panel title="基准参数">
        <div className={styles.form}>
          <Field label="根字号（html font-size）" hint="单位 px">
            <Input type="number" value={root} onChange={setRoot} min={1} ariaLabel="根字号" />
          </Field>
          <Field label="视口宽度" hint="单位 px，移动端常用 375 / 414">
            <Input type="number" value={viewportWidth} onChange={setViewportWidth} min={1} ariaLabel="视口宽度" />
          </Field>
          <Field label="视口高度" hint="单位 px">
            <Input type="number" value={viewportHeight} onChange={setViewportHeight} min={1} ariaLabel="视口高度" />
          </Field>
          <Field label="父容器宽度" hint="百分比换算基准">
            <Input type="number" value={parentWidth} onChange={setParentWidth} min={1} ariaLabel="父容器宽度" />
          </Field>
          <Field label="设计稿宽度" hint="如 750 / 1440">
            <Input type="number" value={designWidth} onChange={setDesignWidth} min={1} ariaLabel="设计稿宽度" />
          </Field>
        </div>
      </Panel>

      <Panel title="单位换算">
        <div className={styles.convertRow}>
          <Input type="number" value={value} onChange={setValue} ariaLabel="数值" />
          <Select
            value={from}
            onChange={(next) => setFrom(next as Unit)}
            ariaLabel="来源单位"
            options={[
              { value: 'px', label: 'px' },
              { value: 'rem', label: 'rem' },
              { value: 'vw', label: 'vw' },
              { value: 'vh', label: 'vh' },
              { value: 'percent', label: '%' },
            ]}
          />
        </div>

        {conversion ? (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 110 }}>单位</th>
                  <th style={{ width: 140 }}>结果</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="mono">px</td>
                  <td className="mono">{format(conversion.px)}</td>
                  <td className="faint">像素值，换算的中间基准</td>
                </tr>
                <tr>
                  <td className="mono">rem</td>
                  <td className="mono">{format(conversion.rem)}</td>
                  <td className="faint">相对根元素字号（当前 {base.root}px）</td>
                </tr>
                <tr>
                  <td className="mono">em</td>
                  <td className="mono">{format(conversion.rem)}</td>
                  <td className="faint">相对父元素字号；若父元素为 {base.root}px 则与 rem 相同</td>
                </tr>
                <tr>
                  <td className="mono">vw</td>
                  <td className="mono">{format(conversion.vw)}</td>
                  <td className="faint">视口宽度的百分比（视口 {base.vw}px）</td>
                </tr>
                <tr>
                  <td className="mono">vh</td>
                  <td className="mono">{format(conversion.vh)}</td>
                  <td className="faint">视口高度的百分比（视口 {base.vh}px）</td>
                </tr>
                <tr>
                  <td className="mono">%</td>
                  <td className="mono">{format(conversion.percent)}</td>
                  <td className="faint">相对父容器宽度（父容器 {base.parent}px）</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.error}>请输入有效的数值</div>
        )}
      </Panel>

      <Panel title={`常用尺寸对照（根字号 ${base.root}px）`}>
        <div className={styles.tableWrap}>
          <table className="data-table">
            <thead>
              <tr>
                <th>px</th>
                <th>rem</th>
                <th>vw（视口 {base.vw}px）</th>
                <th>设计稿 vw（{base.design}px）</th>
              </tr>
            </thead>
            <tbody>
              {COMMON_SIZES.map((size) => (
                <tr key={size}>
                  <td className="mono">{size}</td>
                  <td className="mono">{format(size / base.root)}</td>
                  <td className="mono">{format((size / base.vw) * 100)}</td>
                  <td className="mono faint">{format((size / base.design) * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="设计稿标注换算">
        <div className={styles.convertRow}>
          <Input type="number" value={designValue} onChange={setDesignValue} ariaLabel="设计稿数值" />
          <span className={styles.suffix}>px（按 {base.design}px 设计稿）</span>
        </div>

        {design ? (
          <div className={styles.cards}>
            <div className={styles.card}>
              <span className={styles.cardLabel}>vw</span>
              <span className={styles.cardValue}>{format(design.vw)}vw</span>
              <span className={styles.cardSub}>1vw = {format(base.vw / 100)}px</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>当前视口实际像素</span>
              <span className={styles.cardValue}>{format(design.pxAtViewport)}px</span>
              <span className={styles.cardSub}>在 {base.vw}px 宽视口下</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>rem（1rem={base.root}px）</span>
              <span className={styles.cardValue}>{format((design.vw / 100) * base.vw / base.root)}rem</span>
              <span className={styles.cardSub}>按视口宽度换算</span>
            </div>
          </div>
        ) : (
          <div className={styles.error}>请输入有效的设计稿数值</div>
        )}
      </Panel>
    </ToolLayout>
  )
}
