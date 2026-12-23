import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

type Hand = 'rock' | 'paper' | 'scissors'

const HANDS: { key: Hand; label: string; emoji: string }[] = [
  { key: 'rock', label: '石头', emoji: '✊' },
  { key: 'paper', label: '布', emoji: '✋' },
  { key: 'scissors', label: '剪刀', emoji: '✌️' },
]

const BEATS: Record<Hand, Hand> = { rock: 'scissors', paper: 'rock', scissors: 'paper' }

export default function RpsTool() {
  const [mine, setMine] = useState<Hand | null>(null)
  const [theirs, setTheirs] = useState<Hand | null>(null)
  const [rounds, setRounds] = useState(0)
  const [win, setWin] = useState(0)
  const [lose, setLose] = useState(0)
  const [draw, setDraw] = useState(0)
  const [history, setHistory] = useState<string[]>([])

  const play = (hand: Hand) => {
    const other = HANDS[Math.floor(Math.random() * 3)].key
    setMine(hand)
    setTheirs(other)
    setRounds((value) => value + 1)
    const label = HANDS.filter((item) => item.key === hand)[0].label
    const otherLabel = HANDS.filter((item) => item.key === other)[0].label
    if (hand === other) {
      setDraw((value) => value + 1)
      setHistory((prev) => ['平局：双方都是' + label, ...prev].slice(0, 8))
      return
    }
    if (BEATS[hand] === other) {
      setWin((value) => value + 1)
      setHistory((prev) => ['赢：' + label + ' 胜 ' + otherLabel, ...prev].slice(0, 8))
      return
    }
    setLose((value) => value + 1)
    setHistory((prev) => ['输：' + label + ' 负 ' + otherLabel, ...prev].slice(0, 8))
  }

  const emojiOf = (hand: Hand | null) => {
    if (!hand) return '❔'
    return HANDS.filter((item) => item.key === hand)[0].emoji
  }

  const verdict = mine && theirs ? (mine === theirs ? '平局' : BEATS[mine] === theirs ? '你赢了' : '你输了') : '出拳吧'

  return (
    <ToolLayout description="剪刀石头布：点一下就出拳，实时统计胜平负与最近对战记录，纯本地随机">
      <Panel title="出拳">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          {HANDS.map((item) => (
            <Button key={item.key} variant="ghost" onClick={() => play(item.key)} style={{ fontSize: 16, padding: '12px 22px' }}>
              {item.emoji} {item.label}
            </Button>
          ))}
        </div>
        <div className="row" style={{ gap: 24, marginTop: 18, alignItems: 'center' }}>
          <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 44 }}>{emojiOf(mine)}</span>
            <span className="faint" style={{ fontSize: 12.5 }}>你</span>
          </div>
          <span style={{ fontSize: 18, color: 'var(--text-muted)' }}>VS</span>
          <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 44 }}>{emojiOf(theirs)}</span>
            <span className="faint" style={{ fontSize: 12.5 }}>电脑</span>
          </div>
          <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: mine ? 'var(--accent)' : 'var(--text-muted)', marginLeft: 12 }}>{verdict}</div>
        </div>
      </Panel>

      <Panel title="战绩">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <span className="chip">对局 {rounds}</span>
          <span className="chip">胜 {win}</span>
          <span className="chip">平 {draw}</span>
          <span className="chip">负 {lose}</span>
          <span className="chip">胜率 {rounds > 0 ? Math.round((win / rounds) * 100) : 0}%</span>
        </div>
        {history.length > 0 && (
          <div className="stack" style={{ gap: 4, marginTop: 12 }}>
            {history.map((item, index) => (
              <span key={item + index} className="faint" style={{ fontSize: 12.5 }}>{item}</span>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
