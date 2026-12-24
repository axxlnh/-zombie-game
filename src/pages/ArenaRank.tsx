import React, { useEffect, useRef, useState, type FormEvent } from 'react'
import { Trophy, X } from 'lucide-react'
import { formatScore } from '../game/scoring'
import type { Stats } from '../game/simulation'
import { RunResult } from './RunResult'

type RankedEntry = { id: number; nickname: string; wave: number; kills: number; score: number }
type Receipt = { id: number; nickname: string; rank: number }
type Board = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; entries: RankedEntry[] }

export function ArenaRank({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [attempt,setAttempt] = useState(0)
  const [board,setBoard] = useState<Board>({status:'loading'})
  useEffect(() => {
    const node=dialog.current
    node?.showModal()
    return () => { if (node?.open) node.close() }
  },[])
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response=await fetch('/api/leaderboard',{ signal: controller.signal,cache:'no-store' })
        if (!response.ok) throw new Error()
        const { entries } = await response.json() as { entries: RankedEntry[] }
        if (!Array.isArray(entries)) throw new Error()
        if (!controller.signal.aborted) setBoard({status:'ready',entries})
      } catch { if (!controller.signal.aborted) setBoard({status:'failed'}) }
    }
    void load()
    return () => controller.abort()
  },[attempt])

  return <dialog className="mission-dialog rank-dialog" ref={dialog} aria-labelledby="rank-title" onCancel={event=>{event.preventDefault();close()}}>
    <header className="rank-header"><div><p><Trophy size={16} aria-hidden="true"/> 밤의 폐허 광장</p><h2 id="rank-title">생존 순위표</h2></div><button type="button" className="rank-close" aria-label="순위표 닫기" onClick={close}><X size={22} aria-hidden="true"/></button></header>
    <p className="rank-note">상위 50개 기록 · 같은 점수라면 먼저 등록한 기록이 앞서요.</p>
    {board.status==='loading' ? <p className="rank-empty" role="status">기록을 불러오는 중…</p> : board.status==='failed' ?
      <div className="rank-empty"><p role="status">순위표를 불러오지 못했어요.</p><button type="button" className="neon" onClick={()=>{setBoard({status:'loading'});setAttempt(n=>n+1)}}>다시 불러오기</button></div> : board.entries.length===0 ?
      <p className="rank-empty" role="status">아직 등록된 기록이 없어요. 첫 기록을 남겨 보세요!</p> :
      <table className="score-table"><caption className="sr-only">점수 순으로 정렬한 생존 기록</caption><thead><tr><th scope="col">순위</th><th scope="col">닉네임</th><th scope="col">웨이브</th><th scope="col">처치</th><th scope="col">점수</th></tr></thead><tbody>
        {board.entries.map((entry,index)=><tr key={entry.id}><td>{index+1}</td><th scope="row">{entry.nickname}</th><td>{entry.wave}</td><td>{entry.kills}</td><td>{formatScore(entry.score)}</td></tr>)}
      </tbody></table>}
  </dialog>
}

export function RankedRunResult({ stats, runId, restart, home, openRank }: { stats: Stats; runId: string; restart: () => void; home: () => void; openRank: () => void }) {
  const inFlight = useRef(false)
  const nickname = useRef<HTMLInputElement>(null)
  const [sending,setSending] = useState(false)
  const [receipt,setReceipt] = useState<Receipt | null>(null)
  const [error,setError] = useState('')

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || receipt) return
    const name = nickname.current?.value.trim() ?? ''
    if ([...name].length<2) { setError('공개 닉네임을 2자 이상 적어 주세요.'); nickname.current?.focus(); return }
    inFlight.current=true; setSending(true); setError('')
    try {
      const response=await fetch('/api/leaderboard',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({nickname:name,runId,wave:stats.wave,kills:stats.kills,elapsed:stats.elapsed}), signal:AbortSignal.timeout(12000) })
      const reply = await response.json() as Partial<Receipt> & { error?: string }
      if (!response.ok) {
        setError(typeof reply.error==='string' ? reply.error : '기록을 등록하지 못했어요. 다시 시도해 주세요.')
        if (response.status===400) requestAnimationFrame(()=>nickname.current?.focus())
        return
      }
      if (typeof reply.rank!=='number' || typeof reply.nickname!=='string' || typeof reply.id!=='number') throw new Error()
      setReceipt({id:reply.id,nickname:reply.nickname,rank:reply.rank})
    } catch { setError('순위표에 연결하지 못했어요. 다시 시도해 주세요.') }
    finally { inFlight.current=false; setSending(false) }
  }

  return <RunResult stats={stats} restart={restart} home={home} waiting={sending}>
    <div className="result-registration">
      {receipt ? <p className="rank-success" role="status"><Trophy size={17} aria-hidden="true"/> {receipt.nickname} 님, {formatScore(receipt.rank)}위로 등록했어요!</p> :
        <form onSubmit={register} noValidate>
          <label htmlFor="score-nickname">공개 닉네임</label>
          <div className="registration-fields"><input id="score-nickname" name="nickname" type="text" ref={nickname} maxLength={28} autoComplete="off" spellCheck={false} placeholder="예: 밤산책…" aria-invalid={!!error || undefined} aria-describedby="rank-hint rank-error" readOnly={sending}/><button type="submit" className="neon primary" disabled={sending}>{sending ? '등록 중…' : '순위에 등록'}</button></div>
          <p id="rank-hint">공개할 별명을 2~14자로 적어 주세요. 등록하지 않으면 기록을 남기지 않아요.</p>
          <div id="rank-error" className="rank-error" role="alert">{error}</div>
        </form>}
      <button type="button" className="rank-link" onClick={openRank}><Trophy size={16} aria-hidden="true"/> 순위표 보기</button>
    </div>
  </RunResult>
}
