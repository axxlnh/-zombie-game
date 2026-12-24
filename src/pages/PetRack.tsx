import React, { useState } from 'react'
import { Bird, Cat, Dog, Rabbit } from 'lucide-react'
import { PET_PRICE, petIds, pets, type Pet } from '../game/pets'
import type { Stats } from '../game/simulation'

export function PetIcon({ pet, size = 19 }: { pet: Pet; size?: number }) {
  if (pet==='dog') return <Dog size={size} aria-hidden="true"/>
  if (pet==='cat') return <Cat size={size} aria-hidden="true"/>
  if (pet==='rabbit') return <Rabbit size={size} aria-hidden="true"/>
  if (pet==='crow') return <Bird size={size} aria-hidden="true"/>
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {pet==='bat' ? <path d="M10 11 9 7l3 2 3-2-1 4c4-2 5-5 8-5l-2 9c-2-2-4-1-4 2-2-1-3 0-4 2-1-2-2-3-4-2 0-3-2-4-4-2L2 6c3 0 4 3 8 5Z"/>
      : <><path d="M4 10 3 4l5 3c2-1 6-1 8 0l5-3-1 6 2 4-4 4-6 3-6-3-4-4z"/><path d="m5 12 4-1 2 3-3 2-3-2m14-2-4-1-2 3 3 2 3-2m-8 3h2"/></>}
  </svg>
}

export function PetRack({ stats, toggle }: { stats: Stats; toggle: (pet: Pet) => boolean }) {
  const [notice,setNotice] = useState('')
  return <section className="accessory-rack pet-rack" aria-labelledby="pet-title">
    <h3 id="pet-title">동료 펫 <span>각 {PET_PRICE}코인</span></h3>
    <p>한 마리만 함께 가요. 구입한 펫은 이번 플레이에서 무료로 바꿀 수 있어요.</p>
    <ul>{petIds.map(id=>{
      const item=pets[id], owned=stats.ownedPets.includes(id), active=stats.pet===id
      const action=active ? '쉬게 하기' : owned ? '동행' : '구매'
      return <li key={id} className={active ? 'accessory-worn' : undefined}>
        <span className="accessory-icon" style={{color:item.color}}><PetIcon pet={id}/></span>
        <div><strong>{item.name} {active ? <span className="pet-active">동행 중</span> : owned ? <span className="pet-owned">보유 중</span> : null}</strong><small>{item.ability}</small></div>
        <button type="button" className="accessory-action" disabled={!owned && stats.coins<PET_PRICE} aria-label={`${item.name} ${action}`} onClick={()=>{
          if (toggle(id)) setNotice(active ? `${item.name}와 동행을 끝냈어요.` : owned ? `${item.name}와 함께 가요.` : `${item.name}를 구입해 함께 가요.`)
        }}>{action}</button>
      </li>
    })}</ul>
    <p className="sr-only" role="status">{notice}</p>
  </section>
}
