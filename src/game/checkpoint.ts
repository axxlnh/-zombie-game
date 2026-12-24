import { petIds, type Pet } from './pets'
import { accessoryIds, outfitIds, type Accessory, type Look } from './wardrobe'

const key = 'zombie-arcade.wave.v1'
export const progressKeys = ['hp','maxHp','kills','elapsed','damage','speed','interval','pierce','spread','coins','earned','grenades'] as const
export type WaveCheckpoint = {
  wave: number; look: Look; progress: Record<typeof progressKeys[number],number>
  owned: Accessory[]; worn: Accessory[]; ownedPets: Pet[]; pet: Pet | null
  shop?: { choices: string[]; purchase: string | null; resupplied?: boolean }
}

export function readCheckpoint(): WaveCheckpoint | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const value = JSON.parse(raw) as WaveCheckpoint
    if (!value || !Number.isSafeInteger(value.wave) || value.wave<1 || value.wave>10000) return null
    const { look, progress, owned, worn, ownedPets, pet, shop }=value
    if (!look || !['male','female'].includes(look.character) || !outfitIds.includes(look.outfit)) return null
    if (!progress || !progressKeys.every(k=>Number.isFinite(progress[k]) && progress[k]>=0)) return null
    if (progress.hp<=0 || progress.hp>progress.maxHp || progress.speed<=0 || progress.interval<.075 || progress.grenades>8) return null
    if (!Array.isArray(owned) || !owned.every(id=>accessoryIds.includes(id))) return null
    if (!Array.isArray(worn) || !worn.every(id=>owned.includes(id))) return null
    if (!Array.isArray(ownedPets) || !ownedPets.every(id=>petIds.includes(id)) || (pet!==null && !ownedPets.includes(pet))) return null
    if (shop !== undefined && (!shop || !Array.isArray(shop.choices) || shop.choices.length !== 5 || !shop.choices.every(id=>typeof id==='string') || (shop.purchase!==null && typeof shop.purchase!=='string'))) return null
    if (shop?.resupplied!==undefined && typeof shop.resupplied!=='boolean') return null
    return value
  } catch { return null }
}

export function saveCheckpoint(value: WaveCheckpoint): boolean {
  try { localStorage.setItem(key,JSON.stringify(value)); return true } catch { return false }
}
