import React, { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, Play } from 'lucide-react'
import type { createPortrait } from '../game/avatar'
import { outfitFor, outfitIds, type Look } from '../game/wardrobe'

export function CharacterSetup({ initial, close, enlist }: { initial: Look; close: () => void; enlist: (look: Look) => void }) {
  const [look,setLook] = useState(initial)
  const [portrait,setPortrait] = useState<ReturnType<typeof createPortrait> | null>(null)
  const [portraitFailed,setPortraitFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node=dialog.current
    node?.showModal()
    return () => { if (node?.open) node.close() }
  },[])
  useEffect(() => {
    let closed=false, preview: ReturnType<typeof createPortrait> | undefined
    void import('../game/avatar').then(module => {
      if (closed || !canvas.current) return
      preview=module.createPortrait(canvas.current); setPortrait(preview)
    }).catch(() => { if (!closed) setPortraitFailed(true) })
    return () => { closed=true; preview?.dispose() }
  },[])
  useEffect(() => { portrait?.draw(look) },[portrait,look])
  const selectedOutfit = outfitFor(look)

  return <dialog className="mission-dialog character-dialog" ref={dialog} aria-labelledby="character-title" onCancel={event=>{event.preventDefault();close()}}>
    <h2 id="character-title">캐릭터 선택</h2>
    <form className="character-grid" onSubmit={event=>{event.preventDefault();enlist(look)}}>
      <div className="character-preview" style={{'--outfit-color':selectedOutfit.color} as CSSProperties}>
        <canvas ref={canvas} aria-hidden="true"/>
        {portraitFailed ? <span className="portrait-failed">캐릭터 모습은 전장에서 확인할 수 있어요.</span> : null}
        <div className="portrait-label"><span>{look.character==='male' ? '남자' : '여자'}</span><strong>{selectedOutfit.name}</strong></div>
      </div>
      <div className="character-options">
        <fieldset><legend>캐릭터</legend><div className="character-radios">
          {(['male','female'] as const).map(character=><label key={character} className="character-option"><input type="radio" name="character" checked={look.character===character} onChange={()=>setLook(previous=>({...previous,character}))}/><span>{character==='male' ? '남자' : '여자'}</span></label>)}
        </div></fieldset>
        <fieldset><legend>의상 <small>하나를 골라 주세요</small></legend><div className="outfit-radios">
          {outfitIds.map(outfit=>{
            const {color,name} = outfitFor({...look,outfit})
            return <label key={outfit} className="character-option"><input type="radio" name="outfit" checked={look.outfit===outfit} onChange={()=>setLook(previous=>({...previous,outfit}))}/><i style={{backgroundColor:color}} aria-hidden="true"/><span>{name}{look.character==='female' ? ' · 치마' : ''}</span></label>
          })}
        </div></fieldset>
      </div>
      <div className="character-actions"><button type="button" className="neon" onClick={close}><ArrowLeft size={17} aria-hidden="true"/> 시작 화면</button><button type="submit" className="neon primary"><Play size={18} fill="currentColor" aria-hidden="true"/> 전장으로</button></div>
    </form>
  </dialog>
}
