export type Character = 'male' | 'female'
export type Outfit = 'patrol' | 'neon' | 'street'
export type Look = { character: Character; outfit: Outfit }
export const defaultLook: Look = { character: 'male', outfit: 'patrol' }

export const outfits = {
  patrol: { name: '야간 순찰복', color: '#e2a54f', lower: '#53688d', trim: '#cfebec' },
  neon: { name: '네온 재킷', color: '#a560e2', lower: '#4b3d83', trim: '#9bfff0' },
  street: { name: '스트리트 후드', color: '#55b7a9', lower: '#364d67', trim: '#ffe19a' },
} satisfies Record<Outfit, { name: string; color: string; lower: string; trim: string }>

const pinkStreet = { ...outfits.street, color: '#de80aa' }
export const outfitFor = ({character,outfit}: Look) => character === 'female' && outfit === 'street' ? pinkStreet : outfits[outfit]

export const accessories = {
  ribbon: { name: '분홍 리본', wave: 1, price: 4, slot: 'head', color: '#ff8ecb' },
  glasses: { name: '선글라스', wave: 2, price: 6, slot: 'eyes', color: '#aebcff' },
  necklace: { name: '별 목걸이', wave: 3, price: 8, slot: 'neck', color: '#ffda83' },
  cap: { name: '네온 모자', wave: 4, price: 10, slot: 'head', color: '#8ff5db' },
  mask: { name: '고양이 마스크', wave: 1, price: 8, slot: 'face', color: '#ffa9c9' },
  clip: { name: '별빛 헤어핀', wave: 2, price: 12, slot: 'head', color: '#cbacff' },
  crown: { name: '밤광장의 왕관', wave: 5, price: 500, slot: 'head', color: '#ffda83' },
} as const
export type Accessory = keyof typeof accessories
export const outfitIds = Object.keys(outfits) as Outfit[]
export const accessoryIds = Object.keys(accessories) as Accessory[]
export const HERO_SCALE = 1.26
export const MUZZLE = { side: .255*HERO_SCALE, height: 1.09*HERO_SCALE, forward: 1.02*HERO_SCALE }
