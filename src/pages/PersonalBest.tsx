import React, { useEffect, useRef, useState } from 'react'
import { Trophy, X } from 'lucide-react'
import { readBest, type RecordResult } from '../game/best'
import { formatScore } from '../game/scoring'
import { RecordStats } from './RunResult'

export function PersonalBest({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [{record,unavailable}] = useState(readBest)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => { if (node?.open) node.close() }
  },[])

  return <dialog ref={dialog} className="mission-dialog rank-dialog personal-dialog" aria-labelledby="best-title" aria-describedby="best-note" onCancel={event=>{event.preventDefault();close()}}>
    <header className="rank-header"><div><p><Trophy size={16} aria-hidden="true"/> 밤의 폐허 광장</p><h2 id="best-title">내 최고 기록</h2></div><button type="button" className="rank-close" aria-label="최고 기록 닫기" onClick={close}><X size={22} aria-hidden="true"/></button></header>
    <p className="rank-note" id="best-note">이 브라우저에만 남고, 다른 사람에게는 보이지 않아요.</p>
    {record ? <RecordStats record={record}/> : <p className="rank-empty">{unavailable ? '기록을 읽을 수 없어요. 브라우저의 저장 설정을 확인해 주세요.' : '아직 기록이 없어요. 첫 게임을 끝내면 여기에 남아요.'}</p>}
  </dialog>
}

export function ResultBest({ result }: { result: RecordResult }) {
  return <section className="result-best" aria-labelledby="result-best-title">
    <div className="result-best-heading"><Trophy size={18} aria-hidden="true"/><h3 id="result-best-title">{result.improved ? '새 최고 기록!' : '내 최고 기록'}</h3>{result.record && <strong>{formatScore(result.record.score)}점</strong>}</div>
    <p>{result.unavailable ? '이번 기록을 저장하지 못했어요. 브라우저의 저장 설정을 확인해 주세요.' : '최고 기록은 이 브라우저에만 남아요.'}</p>
  </section>
}
