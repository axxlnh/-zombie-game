import React, { useState, type ReactNode } from 'react'
import { Clock3, Coins, Download } from 'lucide-react'
import type { BestRecord } from '../game/best'
import { clock, saveCard } from '../game/result'
import { formatScore } from '../game/scoring'
import type { Stats } from '../game/simulation'

export function RecordStats({ record }: { record: BestRecord }) {
  return <dl className="result-stats"><div><dt>도달 웨이브</dt><dd>{record.wave}</dd></div><div><dt>처치 수</dt><dd>{record.kills}</dd></div><div><dt>점수</dt><dd>{formatScore(record.score)}</dd></div></dl>
}

export function RunResult({ stats, restart, home, children, waiting = false }: { stats: Stats; restart: () => void; home: () => void; children: ReactNode; waiting?: boolean }) {
  const [download,setDownload] = useState<'ready' | 'busy' | 'done' | 'failed'>('ready')

  async function downloadCard() {
    setDownload('busy')
    try { await saveCard(stats); setDownload('done') } catch { setDownload('failed') }
  }

  return <>
    <h2 id="dialog-title" tabIndex={-1}>쓰러졌어요</h2>
    <div className="run-card">
      <div className="run-card-title"><h3>좀비 아케이드</h3><p>밤의 폐허 광장 생존 기록</p></div>
      <RecordStats record={stats}/>
    </div>
    <div className="run-meta"><span><Clock3 size={14} aria-hidden="true"/> 생존 {clock(stats.elapsed)}</span><span><Coins size={14} aria-hidden="true"/> 모은 코인 {stats.earned}</span></div>
    {children}
    <div className="result-actions"><button type="button" className="neon" disabled={download==='busy'} onClick={downloadCard}><Download size={16} aria-hidden="true"/>{download==='busy' ? '저장 중…' : '결과 이미지 저장'}</button><button type="button" className="neon" onClick={restart} disabled={waiting}>다시 도전</button><button type="button" className="neon" onClick={home} disabled={waiting}>시작 화면</button></div>
    <div className="save-feedback" aria-live="polite">{download==='done' ? '결과 이미지를 내려받았어요.' : download==='failed' ? '저장하지 못했어요. 다시 눌러 주세요.' : ''}</div>
  </>
}
