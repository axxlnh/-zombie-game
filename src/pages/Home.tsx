import React, { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { Bomb, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleDot, Coins, Crosshair, Crown, Footprints, Gamepad2, GitFork, Glasses, Heart, House, Lock, Mouse, Pause, Play, Ribbon, RotateCcw, Shield, Skull, Smartphone, Sparkles, Star, Timer, Trophy, VenetianMask, Volume2, VolumeX, Zap } from 'lucide-react'
import type { Field } from '../game/field'
import { AUTO_UPGRADE_WAVE, FIRST_WAVE_ENEMIES, SUPPLY_PRICE, UPGRADE_PRICE, upgrades, type Purchase, type Stats, type UpgradeId } from '../game/simulation'
import { clock } from '../game/result'
import { ArenaRank, RankedRunResult } from './ArenaRank'
import { PersonalBest, ResultBest } from './PersonalBest'
import { RunResult } from './RunResult'
import { saveBest, type RecordResult } from '../game/best'
import { readCheckpoint, saveCheckpoint, type WaveCheckpoint } from '../game/checkpoint'
import { CharacterSetup } from './CharacterSetup'
import { accessories, accessoryIds, defaultLook, type Accessory, type Look } from '../game/wardrobe'
import { pets, type Pet } from '../game/pets'
import { PetIcon, PetRack } from './PetRack'

const initial: Stats = { phase: 'idle', wave: 1, hp: 100, maxHp: 100, kills: 0, remaining: FIRST_WAVE_ENEMIES, elapsed: 0, boss: null, choices: [], cleared: 0, heal: 0, coins: 0, earned: 0, coinGain: 0, score: 0, grenades: 2, roll: 0, lootSeconds: 0, canThrow: true, canResupply: true, purchase: null, resupplied: false, owned: [], worn: [], pet: null, ownedPets: [], petGuard: false, crowReady: false, petNotice: null }
const upgradeIcons = { power: Crosshair, tempo: Zap, boots: Footprints, armor: Shield, spread: GitFork, pierce: CircleDot }
const accessoryIcons = { ribbon: Ribbon, glasses: Glasses, necklace: Star, cap: null, mask: VenetianMask, clip: Sparkles, crown: Crown }

function Crest() {
  return <svg className="crest" viewBox="0 0 300 118" fill="none" aria-hidden="true">
    <defs><radialGradient id="crest-moon"><stop stopColor="#fff1ff"/><stop offset=".74" stopColor="#e5a8ff"/><stop offset="1" stopColor="#ac58f7"/></radialGradient></defs>
    <circle cx="150" cy="58" r="49" fill="url(#crest-moon)" stroke="#f1daff" strokeWidth="2"/>
    <path d="m109 55 15-25 23 3 15 20-7 19-27 6zm59-23 17 14 8 16-11 13-14-12zm-18 52 21-8 9 11-16 13-23-3z" fill="#a05ad2" opacity=".32"/>
    <path d="M8 113V83l18-8 21 8v10l11-3V66l10-5V49l13-3 18 13v23l15-6v15l20-4 35 5 25-8V71l13-7V48l20-5 8 7v20l10 3V59l24-8 22 9v51z" fill="#170d2a" stroke="#863dc1" strokeWidth="1.6"/>
    <path d="M134 106 137 81 131 70 127 62 125 54 129 39 133 33 136 33 137 36 136 43 133.5 52 135 56 139 43 140 29l17-12 6 2-1 5-13 10 2 9 12-11 16-4 4 5-4 4-9 2-8 13 11-4 13 2 2 6-4 3-9-3-10 10 6 5 5-5 8-1 3 5-12 12-11 4-10 28z" fill="#180b2b" stroke="#eb9aff" strokeOpacity=".65" strokeWidth="1.6"/>
    <path d="m143 79 7-13-2-13m-1 39 9-15 1-15 8-9m-17-19 1 9" stroke="#5b2977" strokeWidth="1.3"/>
    <path d="M71 68h5v6h-5zm9-4h5v6h-5zm0 11h5v6h-5zm133-12h5v6h-5zm8 2h5v6h-5zm0 10h5v6h-5zm46-5h6v7h-6zM24 81h6v7h-6z" fill="#ffb854"/>
  </svg>
}

function Joystick({ field }: { field: RefObject<Field | null> }) {
  const puck = useRef<HTMLSpanElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)
  const origin = useRef({ x: 0,y: 0 })
  const update = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== active.current) return
    const x = event.clientX-origin.current.x, y = event.clientY-origin.current.y
    const scale = Math.max(32,Math.hypot(x,y)), nx = x/scale, ny = y/scale
    field.current?.stick(nx,ny)
    if (puck.current) puck.current.style.transform = `translate(${nx*30}px,${ny*30}px)`
  }
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== active.current) return
    active.current = null; field.current?.stick(0,0)
    if (puck.current) puck.current.style.transform = ''
    if (ring.current) ring.current.hidden = true
  }
  return <div className="joystick-area" aria-hidden="true" onPointerDown={event => {
    if (event.pointerType!=='touch' || active.current !== null) return
    const rect = event.currentTarget.getBoundingClientRect()
    origin.current = { x: event.clientX,y: event.clientY }
    if (ring.current) {
      ring.current.style.left = `${event.clientX-rect.left}px`
      ring.current.style.top = `${event.clientY-rect.top}px`
      ring.current.hidden = false
    }
    active.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); update(event)
  }} onPointerMove={update} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
    <div className="joystick" ref={ring} hidden aria-hidden="true">
      <ChevronUp className="joy-up" size={12}/><ChevronDown className="joy-down" size={12}/>
      <ChevronLeft className="joy-left" size={12}/><ChevronRight className="joy-right" size={12}/>
      <span className="joy-puck" ref={puck}><CircleDot size={19}/></span>
    </div>
  </div>
}

function TouchActions({ field, stats }: { field: RefObject<Field | null>; stats: Stats }) {
  const pointer = useRef<{ id: number; x: number; y: number; swiped: boolean } | null>(null)
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointer.current?.id !== event.pointerId) return
    pointer.current=null; field.current?.fire(false)
  }
  return <div className="touch-actions" aria-label="터치 전투 조작">
    <button type="button" className="touch-action touch-roll" aria-label="구르기" disabled={stats.roll>0} onPointerDown={event => { if (event.button===0) field.current?.roll() }} onClick={event => { if (event.detail===0) field.current?.roll() }}><RotateCcw size={20} aria-hidden="true"/><span>{stats.roll>0 ? `${stats.roll}초` : '구르기'}</span></button>
    <button type="button" className="touch-action touch-grenade" aria-label="수류탄 던지기" disabled={!stats.canThrow} onPointerDown={event => { if (event.button===0) field.current?.toss() }} onClick={event => { if (event.detail===0) field.current?.toss() }}><Bomb size={20} aria-hidden="true"/><span>수류탄 {stats.grenades}</span></button>
    <button type="button" className="touch-action touch-fire" aria-label="발사" aria-describedby="swipe-grenade-hint" onPointerDown={event => {
      if (event.button!==0 || pointer.current!==null) return
      pointer.current={ id:event.pointerId, x:event.clientX, y:event.clientY, swiped:false }; event.currentTarget.setPointerCapture(event.pointerId); field.current?.fire(true)
    }} onPointerMove={event=>{
      const gesture = pointer.current
      if (gesture?.id!==event.pointerId || gesture.swiped || event.pointerType==='mouse' || !stats.canThrow) return
      const up=gesture.y-event.clientY
      if (up<28 || up<Math.abs(event.clientX-gesture.x)) return
      gesture.swiped=true; field.current?.fire(false); field.current?.toss()
    }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onClick={event => { if (event.detail===0) field.current?.fire(true,false) }}><Crosshair size={29} aria-hidden="true"/><span>발사</span><small id="swipe-grenade-hint">↑ 수류탄</small></button>
  </div>
}

function AccessoryRack({ stats, equip }: { stats: Stats; equip: (item: Accessory) => void }) {
  const [notice,setNotice] = useState('')
  return <section className="accessory-rack" aria-labelledby="accessory-title">
    <h3 id="accessory-title">꾸미기 상점</h3>
    <p>장식은 전투 능력에 영향을 주지 않아요.</p>
    <ul>{accessoryIds.map(id=>{
      const item=accessories[id], unlocked=stats.cleared>=item.wave, owned=stats.owned.includes(id), worn=stats.worn.includes(id)
      const Icon=accessoryIcons[id]
      return <li className={`${id==='crown' ? 'accessory-rare' : ''}${worn ? ' accessory-worn' : ''}`} key={id}>
        <span className="accessory-icon" style={{color:item.color}}>{Icon ? <Icon size={19} aria-hidden="true"/> : <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 15v-2a7 7 0 0 1 14 0v2H3Zm14 0 4 2v2h-9l-4-4M10 6v3" strokeLinejoin="round"/></svg>}</span>
        <div><strong>{item.name}</strong><small>{worn ? '착용 중' : owned ? '보유 중' : unlocked ? `${item.price}코인` : <><Lock size={12} aria-hidden="true"/> {item.wave}웨이브 돌파 후{id==='crown' ? ` · ${item.price}코인` : ''}</>}</small></div>
        {unlocked ? <button type="button" className="accessory-action" disabled={!owned && stats.coins<item.price} aria-label={`${item.name} ${worn ? '벗기' : owned ? '착용' : '구매'}`} onClick={()=>{
          equip(id); setNotice(worn ? `${item.name}: 착용을 해제했어요.` : owned ? `${item.name}: 착용했어요.` : `${item.name}: 구입하고 착용했어요.`)
        }}>{worn ? '벗기' : owned ? '착용' : '구매'}</button> : null}
      </li>
    })}</ul>
    <p className="sr-only" role="status">{notice}</p>
  </section>
}

function UpgradeShop({ stats, buy, equip, togglePet, next }: { stats: Stats; buy: (item: Purchase) => void; equip: (item: Accessory) => void; togglePet: (pet: Pet) => boolean; next: () => void }) {
  const [selection,setSelection] = useState<UpgradeId>(stats.choices[0])
  const [shelf,setShelf] = useState<'wardrobe' | 'pets'>('wardrobe')
  const item = upgrades.find(entry => entry.id === (stats.purchase ?? selection))
  return <>
    <div className="dialog-mark"><Coins size={17} aria-hidden="true"/> 보유 코인 <b>{stats.coins}</b></div>
    <h2 id="dialog-title" tabIndex={-1}>심야 보급소</h2>
    <p>무료 강화는 적용됐어요. 추가 강화와 수류탄 보급은 각각 한 번씩 살 수 있어요.</p>
    <div className="shop-list">
      <div className="shop-item"><label htmlFor="shop-upgrade">추가 강화</label><select id="shop-upgrade" value={stats.purchase ?? selection} disabled={!!stats.purchase} onChange={event=>setSelection(event.target.value as UpgradeId)}>
        {stats.choices.map(id=><option value={id} key={id}>{upgrades.find(entry=>entry.id===id)?.name}</option>)}
      </select><small>{item?.value}</small><button type="button" className="neon" disabled={!!stats.purchase || stats.coins<UPGRADE_PRICE} onClick={()=>buy(selection)}><Coins size={17} aria-hidden="true"/> {stats.purchase ? '추가 강화 완료' : `${UPGRADE_PRICE}코인에 강화`}</button></div>
      <div className="shop-item"><strong>수류탄 보급</strong><small>{stats.resupplied ? `수류탄 ${stats.grenades}개 보유` : stats.canResupply ? '수류탄 +2 · 최대 8개' : '수류탄이 가득 찼어요'}</small><button type="button" className="neon" disabled={stats.resupplied || stats.coins<SUPPLY_PRICE || !stats.canResupply} onClick={()=>buy('grenades')}><Bomb size={17} aria-hidden="true"/> {stats.resupplied ? '수류탄 보급 완료' : `${SUPPLY_PRICE}코인에 보급`}</button></div>
    </div>
    <p className="sr-only" role="status">{[stats.purchase && '추가 강화 완료',stats.resupplied && '수류탄 보급 완료'].filter(Boolean).join(', ')}</p>
    <div className="shop-shelves" role="group" aria-label="보급소 진열대">
      <button type="button" aria-pressed={shelf==='wardrobe'} onClick={()=>setShelf('wardrobe')}><Ribbon size={17} aria-hidden="true"/> 꾸미기</button>
      <button type="button" aria-pressed={shelf==='pets'} onClick={()=>setShelf('pets')}><PetIcon pet="dog" size={17}/> 동료 펫</button>
    </div>
    {shelf==='wardrobe' ? <AccessoryRack stats={stats} equip={equip}/> : <PetRack stats={stats} toggle={togglePet}/>}
    <button type="button" className="neon primary dialog-next" onClick={next}><Play size={17} aria-hidden="true"/> 다음 웨이브 시작</button>
  </>
}

function WaveClear({ stats, continueToUpgrades }: { stats: Stats; continueToUpgrades: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null)
  const freshPress = useRef(false)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    title.current?.focus({ preventScroll: true })
    return () => { if (node?.open) node.close() }
  }, [])

  return <dialog ref={dialog} className="mission-dialog dialog-cleared" aria-labelledby="clear-title" aria-describedby="clear-remaining" onCancel={event => event.preventDefault()}>
    <div className="clear-layout">
      <div>
        <h2 ref={title} tabIndex={-1} id="clear-title">웨이브 {stats.wave} 클리어!</h2>
        <p id="clear-remaining" className="clear-remaining">남은 좀비 <b>{stats.remaining}</b></p>
      </div>
      <div className="clear-actions">
        <button type="button" className="neon primary" onPointerDown={event => { freshPress.current = event.button === 0 }} onPointerCancel={() => { freshPress.current = false }} onClick={event => {
          const deliberate = event.detail === 0 || freshPress.current
          freshPress.current = false
          if (deliberate) continueToUpgrades()
        }}>계속하기 <ChevronRight size={19} aria-hidden="true"/></button>
      </div>
    </div>
  </dialog>
}

function Overlay({ stats, select, buy, equip, togglePet, next, resume, restart, home, audio, toggleAudio, children }: { stats: Stats; select: (id: UpgradeId) => void; buy: (item: Purchase) => void; equip: (item: Accessory) => void; togglePet: (pet: Pet) => boolean; next: () => void; resume: () => void; restart: () => void; home: () => void; audio: boolean; toggleAudio: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirm, setConfirm] = useState<'home' | 'restart' | null>(null)
  const ending = stats.phase==='ended'
  const upgrading = stats.phase==='upgrade'
  const shopping = stats.phase==='shop'
  const [intro,setIntro] = useState(ending)
  useEffect(() => {
    const node = dialog.current
    const title = upgrading || shopping ? node?.querySelector('h2') : null
    // Set the native focus target before showModal so Safari never focuses the select on entry.
    title?.setAttribute('autofocus','')
    node?.showModal()
    title?.focus({ preventScroll: true })
    return () => { if (node?.open) node.close() }
  }, [upgrading,shopping])
  useEffect(() => {
    if (!intro) return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delay=window.setTimeout(()=>setIntro(false),reduced ? 480 : 1120)
    return () => window.clearTimeout(delay)
  },[intro])
  useEffect(() => { if (ending && !intro) dialog.current?.querySelector('h2')?.focus({preventScroll:true}) },[ending,intro])
  return <dialog ref={dialog} className={`mission-dialog dialog-${stats.phase}${intro ? ' dialog-intro' : ''}`} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); if (confirm) setConfirm(null); else if (stats.phase === 'paused') resume(); else if (intro) setIntro(false) }}>
    {intro ? <h2 id="dialog-title" className="over-announcement">쓰러졌다…</h2> : stats.phase === 'upgrade' ? <>
      <h2 id="dialog-title" tabIndex={-1}>무료 강화 선택</h2>
      <p>강화 6종 중 무작위로 나온 3개에서 1개를 고르세요.</p>
      <div className="upgrade-list">
        {stats.choices.map(id => {
          const item = upgrades.find(entry => entry.id === id)!, Icon = upgradeIcons[id]
          return <button type="button" key={id} className="upgrade-choice" onClick={() => select(id)}><Icon size={21} aria-hidden="true"/><strong>{item.name}</strong><span>{item.value}</span><small>{item.detail}</small></button>
        })}
      </div>
    </> : stats.phase === 'shop' ? <UpgradeShop stats={stats} buy={buy} equip={equip} togglePet={togglePet} next={next}/> : stats.phase === 'paused' ? <>
      <div className="pause-emblem"><Crest/><h2 id="dialog-title"><Pause size={28} aria-hidden="true"/> {confirm ? '작전 종료' : '일시 정지'}</h2></div>
      {confirm ? <>
        <p>{confirm === 'home' ? '시작 화면으로 나가면, 마지막으로 시작한 웨이브의 처음부터 이어할 수 있어요.' : '저장된 진행을 덮어쓰고 1웨이브부터 다시 시작할까요?'}</p>
        <div className="pause-actions"><button type="button" className="neon" onClick={() => setConfirm(null)}>취소</button><button type="button" className="neon primary" onClick={confirm === 'home' ? home : restart}>{confirm === 'home' ? '시작 화면으로' : '1웨이브부터 시작'}</button></div>
      </> : <div className="pause-actions">
        <button type="button" className="neon primary" onClick={resume}><Play size={21} fill="currentColor" aria-hidden="true"/> 계속하기</button>
        <button type="button" className="neon" onClick={() => setConfirm('restart')}><RotateCcw size={20} aria-hidden="true"/> 처음부터 시작</button>
        <button type="button" className="neon" onClick={toggleAudio}>{audio ? <Volume2 size={20} aria-hidden="true"/> : <VolumeX size={20} aria-hidden="true"/>}{audio ? '소리 끄기' : '소리 켜기'}</button>
        <button type="button" className="neon" onClick={() => setConfirm('home')}><House size={20} aria-hidden="true"/> 시작 화면으로</button>
      </div>}
    </> : children}
  </dialog>
}

export default function Home() {
  const viewport = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), startButton = useRef<HTMLButtonElement>(null), field = useRef<Field | null>(null)
  const damageTint = useRef<HTMLDivElement>(null)
  const [stats, setStats] = useState(initial)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [audio, setAudio] = useState(true)
  const [ranking,setRanking] = useState(false)
  const [bestResult,setBestResult] = useState<RecordResult | null>(null)
  const [choosing,setChoosing] = useState(false)
  const [checkpoint,setCheckpoint] = useState(readCheckpoint)
  const chosen = useRef<Look>(defaultLook)
  const runId = useRef('')
  const { phase, hp, maxHp } = stats

  useEffect(() => {
    let active = true, lastPhase: Stats['phase'] = 'idle'
    void import('../game/field').then(({ createField }) => {
      if (!active || !viewport.current || !damageTint.current) return
      field.current = createField(viewport.current,nextStats => {
        if (import.meta.env.LOCAL_RECORDS && nextStats.phase === 'ended' && lastPhase !== 'ended') setBestResult(saveBest(nextStats))
        lastPhase = nextStats.phase
        setStats(nextStats)
      },damageTint.current,save=>{ if (saveCheckpoint(save)) setCheckpoint(save) })
      setStatus('ready')
    }).catch(() => { if (active) setStatus('failed') })
    return () => { active = false; field.current?.dispose(); field.current = null }
  }, [])

  const focusStage = () => window.requestAnimationFrame(() => stage.current?.focus({ preventScroll: true }))
  const start = (look: Look, saved?: WaveCheckpoint) => {
    chosen.current=look; setChoosing(false)
    if (!import.meta.env.LOCAL_RECORDS) runId.current=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    field.current?.sound(audio); field.current?.start(look,saved); focusStage()
  }
  const toggleAudio = () => { field.current?.sound(!audio); setAudio(!audio) }
  const resume = () => { field.current?.pause(); focusStage() }
  const select = (id: UpgradeId) => field.current?.select(id)
  const buy = (item: Purchase) => field.current?.buy(item)
  const equip = (item: Accessory) => field.current?.accessory(item)
  const togglePet = (pet: Pet) => field.current?.pet(pet) ?? false
  const next = () => { field.current?.next(); focusStage() }
  const home = () => { field.current?.home(); window.requestAnimationFrame(() => startButton.current?.focus({ preventScroll: true })) }
  const restart = () => start(chosen.current)
  const openRecords = () => setRanking(true)

  return <main ref={stage} className={`stage stage-${phase}`} aria-label="좀비 아케이드" tabIndex={-1}>
    <div className="viewport" ref={viewport}>{(phase === 'playing' || phase === 'looting') && <Joystick field={field}/>}</div><div className="vignette" aria-hidden="true"/><div className="damage-tint" ref={damageTint} aria-hidden="true"/>
    {phase === 'idle' ? <div className="title-screen">
      <button type="button" className="sound-button" onClick={toggleAudio} aria-label="게임 소리" aria-pressed={audio} disabled={status !== 'ready'} title={audio ? '소리 끄기' : '소리 켜기'}>{audio ? <Volume2 size={20} aria-hidden="true"/> : <VolumeX size={20} aria-hidden="true"/>}</button>
      <div className="title-content">
        <p className="title-kicker"><i/> 밤의 폐허 광장 <i/></p>
        <div className="game-logo"><Crest/><h1><span>좀비</span> <span>아케이드</span></h1><span className="logo-controller"><Gamepad2 size={29} strokeWidth={2.1} aria-hidden="true"/></span></div>
        <p className="title-tagline"><span aria-hidden="true">//</span> 쏘고, 구르고, 끝까지 버텨라. <span aria-hidden="true">//</span></p>
        {checkpoint && status === 'ready' && <button type="button" className="neon primary start" onClick={()=>start(checkpoint.look,checkpoint)}><Play size={24} fill="currentColor" aria-hidden="true"/> {checkpoint.shop ? `${checkpoint.wave}웨이브 보급소 이어하기` : `${checkpoint.wave}웨이브 이어하기`}</button>}
        <button ref={startButton} type="button" className={checkpoint && status === 'ready' ? 'neon title-rank' : 'neon primary start'} disabled={status !== 'ready'} onClick={()=>setChoosing(true)}>{checkpoint && status === 'ready' ? <RotateCcw size={18} aria-hidden="true"/> : <Play size={24} fill="currentColor" aria-hidden="true"/>} {status === 'loading' ? '전장 불러오는 중…' : status === 'failed' ? '전장을 열 수 없어요' : checkpoint ? '새 게임 시작' : '게임 시작'}</button>
        <button type="button" className="neon title-rank" onClick={openRecords}><Trophy size={18} aria-hidden="true"/> {import.meta.env.LOCAL_RECORDS ? '내 최고 기록' : '생존 순위표'}</button>
        {status === 'failed' && <p className="stage-error" role="status">다른 브라우저에서 열거나 하드웨어 가속 설정을 확인해 주세요.</p>}
        <div className="title-controls" aria-label="조작 방법"><div className="pc-controls"><span className="keys" aria-label="W A S D"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> 이동 <i/> <Mouse size={16} aria-hidden="true"/> 클릭 사격 <i/> <kbd>Space</kbd> 구르기 <kbd>G</kbd> 수류탄</div><div className="touch-controls"><Smartphone size={16} aria-hidden="true"/> 오른쪽을 밀어 이동 · 왼쪽에서 발사</div></div>
        <p className="boss-tip"><Skull size={19} fill="currentColor" aria-hidden="true"/> 5웨이브마다 보스 좀비가 나와요!</p>
      </div>
      <footer className="title-signature" translate="no"><span>QUARANTINE <b>07</b></span><small className="creator-credit">© naya</small></footer>
    </div> : <>
      <h1 className="sr-only">좀비 아케이드 전장</h1>
      <div className="hud">
        <div className="hud-left"><div className="health hud-pill"><Heart size={17} fill="currentColor" aria-hidden="true"/><div className="health-track" role="progressbar" aria-label="체력" aria-valuenow={hp} aria-valuemax={maxHp}><i style={{ width: `${hp/maxHp*100}%` }}/></div><strong>{hp}<span className="health-max"> / {maxHp}</span></strong></div>
          <div className="hud-wave"><strong>웨이브 <b data-testid="wave">{stats.wave}</b></strong><span>남은 좀비 <b data-testid="remaining">{stats.remaining}</b></span></div>
          {stats.pet && <div className="hud-pet" style={{color:pets[stats.pet].color}}><PetIcon pet={stats.pet} size={15}/> {pets[stats.pet].name}{stats.pet==='bat' && <span>{stats.petGuard ? '방어 준비' : '방어 소진'}</span>}{stats.pet==='crow' && (phase==='playing'||phase==='paused') && <span>{stats.crowReady ? '유인 준비' : '유인 소진'}</span>}</div>}
          <div className="hud-feedback" aria-live="polite" aria-atomic="true">
            {stats.heal > 0 && <span><Heart size={14} fill="currentColor" aria-hidden="true"/> 체력 +{stats.heal}</span>}
            {stats.coinGain>0 && <span className="coin-feedback"><Coins size={14} aria-hidden="true"/> 코인 +{stats.coinGain}</span>}
            {stats.petNotice==='guard' && <span className="pet-feedback"><Shield size={14} aria-hidden="true"/> 박쥐가 물림을 막았어요</span>}
            {stats.petNotice==='charm' && <span className="charm-feedback"><Heart size={14} aria-hidden="true"/> 체력 조각 발견 · 최대 체력 +1</span>}
            {stats.petNotice==='lure' && <span className="pet-feedback"><PetIcon pet="crow" size={14}/> 까마귀가 좀비를 유인했어요</span>}
          </div></div>
        <div className="hud-right"><div className="hud-pill" aria-label={`처치 수 ${stats.kills}`}><Skull size={16} aria-hidden="true"/><strong data-testid="kills">{stats.kills}</strong></div><div className="hud-pill hud-coin" aria-label={`코인 ${stats.coins}개`}><Coins size={16} aria-hidden="true"/><strong data-testid="coins">{stats.coins}</strong></div><div className="hud-pill hud-time" aria-label={`생존 시간 ${clock(stats.elapsed)}`}><Timer size={16} aria-hidden="true"/><strong>{clock(stats.elapsed)}</strong></div><button type="button" className="hud-pause" onClick={resume} disabled={phase === 'cleared'} aria-label="일시 정지"><Pause size={18} aria-hidden="true"/></button></div>
      </div>
      {stats.boss !== null && <div className="boss-hud"><span><Skull size={15} aria-hidden="true"/> 보스 좀비</span><div role="progressbar" aria-label="보스 체력" aria-valuenow={Math.ceil(stats.boss*100)}><i style={{ width: `${stats.boss*100}%` }}/></div></div>}
      {phase === 'playing' && <><TouchActions field={field} stats={stats}/><div className="field-controls"><span>WASD 이동</span><span>클릭 사격</span><span>Space 구르기 · {stats.roll>0 ? `${stats.roll}초` : '준비'}</span><span>G 수류탄 {stats.grenades}</span></div></>}
      {phase === 'looting' && <div className="loot-banner">
        <div role="status"><h2>웨이브 {stats.wave} 클리어!</h2><p>{stats.wave === AUTO_UPGRADE_WAVE ? '코인과 상자를 주우세요. 시간이 끝나면 무료 강화가 열려요.' : '시간이 끝나면 남은 코인과 상자는 사라져요.'}</p></div>
        <span className="loot-clock" role="timer" aria-label="남은 보상 시간"><Timer size={17} aria-hidden="true"/> <b>{stats.lootSeconds}</b>초</span>
      </div>}
    </>}
    {phase === 'cleared' && <WaveClear stats={stats} continueToUpgrades={()=>field.current?.openUpgrades()}/>}
    {(phase === 'paused' || phase === 'upgrade' || phase === 'shop' || phase === 'ended') && <Overlay key={phase} stats={stats} select={select} buy={buy} equip={equip} togglePet={togglePet} next={next} resume={resume} restart={restart} home={home} audio={audio} toggleAudio={toggleAudio}>
      {phase === 'ended' && (import.meta.env.LOCAL_RECORDS
        ? <RunResult stats={stats} restart={restart} home={home}>{bestResult && <ResultBest result={bestResult}/>}</RunResult>
        : <RankedRunResult stats={stats} runId={runId.current} restart={restart} home={home} openRank={openRecords}/>)}
    </Overlay>}
    {choosing ? <CharacterSetup initial={chosen.current} close={()=>setChoosing(false)} enlist={start}/> : null}
    {ranking && (import.meta.env.LOCAL_RECORDS ? <PersonalBest close={()=>setRanking(false)}/> : <ArenaRank close={()=>setRanking(false)}/>)}
  </main>
}
